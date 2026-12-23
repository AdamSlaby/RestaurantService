package pl.restaurant.security.autoconfigure;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.security.ResourceServerPolicy;

@Validated
@ConfigurationProperties(prefix = "app.keycloak")
public record ResourceServerProperties(@NotBlank String clientId) implements ResourceServerPolicy {
}
