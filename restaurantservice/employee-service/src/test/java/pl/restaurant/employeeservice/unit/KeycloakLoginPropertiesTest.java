package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.employeeservice.business.configuration.KeycloakLoginProperties;
import pl.restaurant.employeeservice.business.service.KeycloakLoginPolicy;

import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;

class KeycloakLoginPropertiesTest {
    private static final String[] COMPLETE = {
            "app.keycloak.login.url=http://localhost:8080/realms/restaurant/protocol/openid-connect/token",
            "app.keycloak.logout.url=http://localhost:8080/realms/restaurant/protocol/openid-connect/logout",
            "app.keycloak.grant-type=password",
            "app.keycloak.client-id=employee-service",
            "app.keycloak.client-secret=secret"
    };

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheLoginSettings() {
        runner.withPropertyValues(COMPLETE).run(context -> {
            KeycloakLoginPolicy policy = context.getBean(KeycloakLoginPolicy.class);
            assertThat(policy.loginUrl()).isEqualTo("http://localhost:8080/realms/restaurant/protocol/openid-connect/token");
            assertThat(policy.logoutUrl()).isEqualTo("http://localhost:8080/realms/restaurant/protocol/openid-connect/logout");
            assertThat(policy.grantType()).isEqualTo("password");
            assertThat(policy.clientId()).isEqualTo("employee-service");
        });
    }

    @Test
    void withoutTheLoginUrlTheServiceDoesNotStart() {
        runner.withPropertyValues(without("app.keycloak.login.url"))
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("login"));
    }

    @Test
    void withoutTheGrantTypeTheServiceDoesNotStart() {
        runner.withPropertyValues(without("app.keycloak.grant-type"))
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("grantType"));
    }

    private static String[] without(String key) {
        return Arrays.stream(COMPLETE).filter(value -> !value.startsWith(key + "=")).toArray(String[]::new);
    }

    @EnableConfigurationProperties(KeycloakLoginProperties.class)
    static class Config {
    }
}
