package pl.restaurant.orderservice.business.configuration;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakPolicy;

import java.time.Duration;

@Validated
@ConfigurationProperties(prefix = "app.keycloak")
public record KeycloakProperties(@NotBlank String serverUrl, @NotBlank String realm, @NotBlank String tokenPath,
                                 @NotBlank String clientId, @NotBlank String clientSecret, @NotNull Duration renewBefore)
        implements KeycloakPolicy {
}
