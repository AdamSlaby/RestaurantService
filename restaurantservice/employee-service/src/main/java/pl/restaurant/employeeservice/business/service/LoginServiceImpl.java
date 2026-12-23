package pl.restaurant.employeeservice.business.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import pl.restaurant.employeeservice.api.request.Credentials;
import pl.restaurant.employeeservice.api.request.LogoutRequest;
import pl.restaurant.employeeservice.api.response.KeycloakResponse;
import pl.restaurant.employeeservice.business.exception.InvalidLoginCredentialsException;

@Slf4j
@Service
public class LoginServiceImpl implements LoginService {
    private final RestClient restClient;
    private final KeycloakLoginPolicy policy;

    public LoginServiceImpl(RestClient.Builder restClientBuilder, KeycloakLoginPolicy policy) {
        this.restClient = restClientBuilder.build();
        this.policy = policy;
    }

    @Override
    public KeycloakResponse login(Credentials credentials) {
        MultiValueMap<String, String> map = new LinkedMultiValueMap<>();
        map.add("username", credentials.getUsername());
        map.add("password", credentials.getPassword());
        map.add("client_id", policy.clientId());
        map.add("client_secret", policy.clientSecret());
        map.add("grant_type", policy.grantType());

        try {
            return restClient.post().uri(policy.loginUrl()).contentType(MediaType.APPLICATION_FORM_URLENCODED).body(map)
                    .retrieve().body(KeycloakResponse.class);
        } catch (Exception ex) {
            throw new InvalidLoginCredentialsException();
        }
    }

    @Override
    public void logout(LogoutRequest request) {
        MultiValueMap<String, String> map = new LinkedMultiValueMap<>();
        map.add("client_id", policy.clientId());
        map.add("client_secret", policy.clientSecret());
        map.add("refresh_token", request.getRefreshToken());

        try {
            restClient.post().uri(policy.logoutUrl()).contentType(MediaType.APPLICATION_FORM_URLENCODED).body(map)
                    .retrieve().toBodilessEntity();
        } catch (Exception ex) {
            log.warn("Keycloak logout failed ({})", ex.getClass().getName());
        }
    }
}
