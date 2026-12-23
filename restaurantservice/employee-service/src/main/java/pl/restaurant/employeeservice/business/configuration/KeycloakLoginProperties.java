package pl.restaurant.employeeservice.business.configuration;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.employeeservice.business.service.KeycloakLoginPolicy;

@Validated
@ConfigurationProperties(prefix = "app.keycloak")
public record KeycloakLoginProperties(@Valid @NotNull Endpoint login, @Valid @NotNull Endpoint logout,
                                      @NotBlank String grantType, @NotBlank String clientId, @NotBlank String clientSecret)
        implements KeycloakLoginPolicy {

    @Override
    public String loginUrl() {
        return login.url();
    }

    @Override
    public String logoutUrl() {
        return logout.url();
    }

    public record Endpoint(@NotBlank String url) {
    }
}
