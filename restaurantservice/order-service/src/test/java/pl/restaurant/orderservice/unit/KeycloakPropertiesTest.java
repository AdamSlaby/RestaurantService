package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.orderservice.business.configuration.KeycloakProperties;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakPolicy;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class KeycloakPropertiesTest {
    private static final String[] VALID = {"app.keycloak.server-url=http://localhost:8080/", "app.keycloak.realm=restaurant",
            "app.keycloak.token-path=/realms/{realm}/protocol/openid-connect/token", "app.keycloak.client-id=order-service",
            "app.keycloak.client-secret=s3cret", "app.keycloak.renew-before=60s"};

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheKeycloakSettings() {
        runner.withPropertyValues(VALID).run(context -> {
            KeycloakPolicy policy = context.getBean(KeycloakPolicy.class);
            assertThat(policy.serverUrl()).isEqualTo("http://localhost:8080/");
            assertThat(policy.tokenPath()).isEqualTo("/realms/{realm}/protocol/openid-connect/token");
            assertThat(policy.clientId()).isEqualTo("order-service");
            assertThat(policy.renewBefore()).isEqualTo(Duration.ofSeconds(60));
        });
    }

    @Test
    void withoutTheClientSecretTheServiceDoesNotStart() {
        runner.withPropertyValues(VALID).withPropertyValues("app.keycloak.client-secret=")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("clientSecret"));
    }

    @EnableConfigurationProperties(KeycloakProperties.class)
    static class Config {
    }
}
