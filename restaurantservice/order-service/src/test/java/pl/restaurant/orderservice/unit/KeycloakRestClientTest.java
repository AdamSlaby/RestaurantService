package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import pl.restaurant.orderservice.business.exception.KeycloakErrorException;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakPolicy;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakRestClient;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.ExpectedCount.once;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class KeycloakRestClientTest {
    private static final String TOKEN_URL = "http://keycloak.example/realms/restaurant/protocol/openid-connect/token";

    private final MutableClock clock = new MutableClock();
    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final KeycloakRestClient client = new KeycloakRestClient(policy(), builder, clock);

    @Test
    void theTokenIsRequestedWithTheClientCredentialsAndReusedUntilShortlyBeforeItExpires() {
        server.expect(once(), requestTo(TOKEN_URL)).andExpect(method(HttpMethod.POST))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_FORM_URLENCODED))
                .andExpect(content().formData(form()))
                .andRespond(withSuccess(token("first", 300), MediaType.APPLICATION_JSON));

        String first = client.accessToken();
        clock.advance(Duration.ofSeconds(239));
        String reused = client.accessToken();

        server.verify();
        assertThat(first).isEqualTo("first");
        assertThat(reused).isEqualTo("first");
    }

    @Test
    void aNewTokenIsRequestedOnceTheOldOneIsAboutToExpire() {
        server.expect(requestTo(TOKEN_URL)).andRespond(withSuccess(token("first", 300), MediaType.APPLICATION_JSON));
        server.expect(requestTo(TOKEN_URL)).andRespond(withSuccess(token("second", 300), MediaType.APPLICATION_JSON));

        client.accessToken();
        clock.advance(Duration.ofSeconds(240));

        assertThat(client.accessToken()).isEqualTo("second");
        server.verify();
    }

    @Test
    void aRefusedClientBecomesAKeycloakError() {
        server.expect(requestTo(TOKEN_URL)).andRespond(withStatus(HttpStatus.UNAUTHORIZED).contentType(MediaType.APPLICATION_JSON)
                .body("{\"error\":\"unauthorized_client\",\"error_description\":\"Invalid client or Invalid client credentials\"}"));

        assertThatThrownBy(client::accessToken).isInstanceOf(KeycloakErrorException.class)
                .hasMessage("Keycloak refused the service token");
    }

    @Test
    void anAnswerWithoutATokenBecomesAKeycloakError() {
        server.expect(requestTo(TOKEN_URL)).andRespond(withSuccess("{\"expires_in\":300}", MediaType.APPLICATION_JSON));

        assertThatThrownBy(client::accessToken).isInstanceOf(KeycloakErrorException.class)
                .hasMessage("Keycloak returned no service token");
    }

    private static String token(String value, int expiresIn) {
        return "{\"access_token\":\"" + value + "\",\"expires_in\":" + expiresIn
                + ",\"refresh_expires_in\":0,\"token_type\":\"Bearer\",\"scope\":\"profile email\"}";
    }

    private static MultiValueMap<String, String> form() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", "order-service");
        form.add("client_secret", "s3cret");
        return form;
    }

    private static KeycloakPolicy policy() {
        return new KeycloakPolicy() {
            @Override
            public String serverUrl() {
                return "http://keycloak.example/";
            }

            @Override
            public String realm() {
                return "restaurant";
            }

            @Override
            public String tokenPath() {
                return "/realms/{realm}/protocol/openid-connect/token";
            }

            @Override
            public String clientId() {
                return "order-service";
            }

            @Override
            public String clientSecret() {
                return "s3cret";
            }

            @Override
            public Duration renewBefore() {
                return Duration.ofSeconds(60);
            }
        };
    }

    private static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-12-22T12:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
