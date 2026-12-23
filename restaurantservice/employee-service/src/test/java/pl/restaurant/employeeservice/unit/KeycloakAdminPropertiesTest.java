package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.employeeservice.business.configuration.KeycloakAdminProperties;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAdminPolicy;

import static org.assertj.core.api.Assertions.assertThat;

class KeycloakAdminPropertiesTest {
    private static final String[] COMPLETE = {
            "app.keycloak.server-url=http://localhost:8080/",
            "app.keycloak.realm=restaurant",
            "app.keycloak.client-id=employee-service",
            "app.keycloak.client-secret=secret",
            "app.keycloak.username=admin",
            "app.keycloak.password=password",
            "app.keycloak.clients=employee-service,news-service"
    };

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheKeycloakAdminSettings() {
        runner.withPropertyValues(COMPLETE).run(context -> {
            KeycloakAdminPolicy policy = context.getBean(KeycloakAdminPolicy.class);
            assertThat(policy.serverUrl()).isEqualTo("http://localhost:8080/");
            assertThat(policy.realm()).isEqualTo("restaurant");
            assertThat(policy.clientId()).isEqualTo("employee-service");
            assertThat(policy.username()).isEqualTo("admin");
            assertThat(policy.clients()).containsExactly("employee-service", "news-service");
        });
    }

    @Test
    void withoutTheClientSecretTheServiceDoesNotStart() {
        runner.withPropertyValues(without("app.keycloak.client-secret"))
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("clientSecret"));
    }

    @Test
    void withoutTheServiceClientsTheServiceDoesNotStart() {
        runner.withPropertyValues(without("app.keycloak.clients"))
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("clients"));
    }

    private static String[] without(String key) {
        return java.util.Arrays.stream(COMPLETE).filter(value -> !value.startsWith(key + "=")).toArray(String[]::new);
    }

    @EnableConfigurationProperties(KeycloakAdminProperties.class)
    static class Config {
    }
}
