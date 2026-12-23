package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import pl.restaurant.employeeservice.api.request.Credentials;
import pl.restaurant.employeeservice.api.request.LogoutRequest;
import pl.restaurant.employeeservice.api.response.KeycloakResponse;
import pl.restaurant.employeeservice.business.exception.InvalidLoginCredentialsException;
import pl.restaurant.employeeservice.business.service.KeycloakLoginPolicy;
import pl.restaurant.employeeservice.business.service.LoginServiceImpl;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

@ExtendWith(OutputCaptureExtension.class)
class LoginServiceKeycloakTest {
    private static final String TOKEN_URL = "http://keycloak.test/realms/restaurant/protocol/openid-connect/token";
    private static final String LOGOUT_URL = "http://keycloak.test/realms/restaurant/protocol/openid-connect/logout";

    private final RestClient.Builder restClientBuilder = RestClient.builder();
    private final MockRestServiceServer keycloak = MockRestServiceServer.bindTo(restClientBuilder).build();
    private final LoginServiceImpl loginService = new LoginServiceImpl(restClientBuilder, new TestPolicy());

    @Test
    void logsInWithThePasswordGrantOfTheEmployeeServiceClient() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("username", "marek-7");
        form.add("password", "employee-password");
        form.add("client_id", "employee-service");
        form.add("client_secret", "secret");
        form.add("grant_type", "password");
        keycloak.expect(requestTo(TOKEN_URL)).andExpect(method(HttpMethod.POST))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_FORM_URLENCODED))
                .andExpect(content().formData(form))
                .andRespond(withSuccess("""
                        {"access_token":"access","refresh_token":"refresh","expires_in":300,"refresh_expires_in":1800,"token_type":"Bearer"}""",
                        MediaType.APPLICATION_JSON));

        KeycloakResponse response = loginService.login(new Credentials("marek-7", "employee-password"));

        keycloak.verify();
        assertThat(response.getAccess_token()).isEqualTo("access");
        assertThat(response.getRefresh_token()).isEqualTo("refresh");
        assertThat(response.getExpires_in()).isEqualTo("300");
        assertThat(response.getToken_type()).isEqualTo("Bearer");
    }

    @Test
    void refusedCredentialsBecomeTheInvalidLoginAnswer() {
        keycloak.expect(requestTo(TOKEN_URL)).andRespond(withStatus(org.springframework.http.HttpStatus.UNAUTHORIZED)
                .contentType(MediaType.APPLICATION_JSON).body("{\"error\":\"invalid_grant\"}"));

        assertThatThrownBy(() -> loginService.login(new Credentials("marek-7", "wrong")))
                .isInstanceOf(InvalidLoginCredentialsException.class);
    }

    @Test
    void logsOutWithTheRefreshTokenOfTheEmployeeServiceClient() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", "employee-service");
        form.add("client_secret", "secret");
        form.add("refresh_token", "eyJ.refresh");
        keycloak.expect(requestTo(LOGOUT_URL)).andExpect(method(HttpMethod.POST))
                .andExpect(content().formData(form))
                .andRespond(withStatus(org.springframework.http.HttpStatus.NO_CONTENT));

        loginService.logout(new LogoutRequest("eyJ.refresh"));

        keycloak.verify();
    }

    @Test
    void aFailedLogoutIsLoggedByTypeWithoutTheExceptionMessageAndStillAnswers(CapturedOutput output) {
        keycloak.expect(requestTo(LOGOUT_URL)).andRespond(withException(new IOException("connection refused by keycloak:8080")));

        assertThatNoException().isThrownBy(() -> loginService.logout(new LogoutRequest("eyJ.refresh")));

        assertThat(output).contains("Keycloak logout failed (org.springframework.web.client.ResourceAccessException)")
                .doesNotContain("connection refused", "eyJ.refresh", "\tat ");
    }

    private static final class TestPolicy implements KeycloakLoginPolicy {
        public String loginUrl() {
            return TOKEN_URL;
        }

        public String logoutUrl() {
            return LOGOUT_URL;
        }

        public String grantType() {
            return "password";
        }

        public String clientId() {
            return "employee-service";
        }

        public String clientSecret() {
            return "secret";
        }
    }
}
