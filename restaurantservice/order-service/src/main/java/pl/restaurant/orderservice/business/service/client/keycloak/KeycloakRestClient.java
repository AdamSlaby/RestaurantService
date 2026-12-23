package pl.restaurant.orderservice.business.service.client.keycloak;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import pl.restaurant.orderservice.business.exception.KeycloakErrorException;

import java.time.Clock;
import java.time.Instant;

@Component
public class KeycloakRestClient implements KeycloakClient {
    private final KeycloakPolicy policy;
    private final RestClient restClient;
    private final Clock clock;
    private String token;
    private Instant renewAt = Instant.MIN;

    public KeycloakRestClient(KeycloakPolicy policy, RestClient.Builder restClientBuilder, Clock clock) {
        this.policy = policy;
        this.restClient = restClientBuilder.baseUrl(policy.serverUrl()).build();
        this.clock = clock;
    }

    @Override
    public synchronized String accessToken() {
        Instant now = clock.instant();
        if (token == null || !now.isBefore(renewAt)) {
            KeycloakTokenResponse response = requestToken();
            token = response.accessToken();
            renewAt = now.plusSeconds(response.expiresIn()).minus(policy.renewBefore());
        }
        return token;
    }

    private KeycloakTokenResponse requestToken() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", policy.clientId());
        form.add("client_secret", policy.clientSecret());
        KeycloakTokenResponse response;
        try {
            response = restClient.post()
                    .uri(policy.tokenPath(), policy.realm())
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(KeycloakTokenResponse.class);
        } catch (RestClientException ex) {
            throw new KeycloakErrorException("Keycloak refused the service token");
        }
        if (response == null || response.accessToken() == null || response.expiresIn() == null) {
            throw new KeycloakErrorException("Keycloak returned no service token");
        }
        return response;
    }
}
