package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpEntity;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;
import pl.restaurant.employeeservice.api.request.LogoutRequest;
import pl.restaurant.employeeservice.business.service.LoginServiceImpl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@SuppressWarnings("removal")
@ExtendWith(OutputCaptureExtension.class)
class LoginServiceLogoutTest {
    private final RestTemplate restTemplate = mock(RestTemplate.class);
    private final LoginServiceImpl loginService = new LoginServiceImpl(restTemplate);

    @Test
    void aFailedLogoutIsLoggedByTypeWithoutTheExceptionMessageAndStillAnswers(CapturedOutput output) {
        when(restTemplate.postForEntity(nullable(String.class), any(HttpEntity.class), eq(Object.class)))
                .thenThrow(new ResourceAccessException("I/O error on POST request for \"http://keycloak:8080/realms/restaurant/protocol/openid-connect/logout\""));

        assertThatNoException().isThrownBy(() -> loginService.logout(new LogoutRequest("eyJ.refresh")));

        assertThat(output).contains("Keycloak logout failed (org.springframework.web.client.ResourceAccessException)")
                .doesNotContain("I/O error", "eyJ.refresh", "\tat ");
    }
}
