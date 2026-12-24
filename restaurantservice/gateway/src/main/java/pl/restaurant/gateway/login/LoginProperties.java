package pl.restaurant.gateway.login;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.net.URI;

@Validated
@ConfigurationProperties("app.login")
public record LoginProperties(@NotBlank String issuer, @NotBlank String realmUrl, @NotBlank String clientId,
		@NotBlank String clientSecret, @NotBlank String frontendUrl) implements LoginPolicy {
	@Override
	public String callbackUrl() {
		return frontendUrl + "/api/login/oauth2/code/" + KeycloakRegistration.ID;
	}

	@Override
	public URI workerPage() {
		return URI.create(frontendUrl + "/admin");
	}

	@Override
	public URI loginPage() {
		return URI.create(frontendUrl + "/login");
	}

	@Override
	public URI failedLoginPage() {
		return URI.create(frontendUrl + "/login?failed");
	}
}
