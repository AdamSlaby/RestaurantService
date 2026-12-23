package pl.restaurant.employeeservice.business.configuration;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAdminPolicy;

import java.util.List;

@Validated
@ConfigurationProperties(prefix = "app.keycloak")
public record KeycloakAdminProperties(@NotBlank String serverUrl, @NotBlank String realm, @NotBlank String clientId,
                                      @NotBlank String clientSecret, @NotBlank String username, @NotBlank String password,
                                      @NotEmpty List<@NotBlank String> clients)
        implements KeycloakAdminPolicy {
}
