package pl.restaurant.gateway.login;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.net.URI;

@Validated
@ConfigurationProperties("app.login")
public record LoginProperties(@NotBlank String issuer, @NotBlank String realmUrl, @NotBlank String clientId,
		@NotBlank String clientSecret, @NotBlank String frontendUrl,
		@NotBlank @Pattern(regexp = "/.*\\{registration}.*") String callbackPath,
		@NotBlank @Pattern(regexp = "/.*") String workerPagePath,
		@NotBlank @Pattern(regexp = "/.*") String loginPagePath,
		@NotBlank @Pattern(regexp = "/.*") String failedLoginPagePath) implements LoginPolicy {
	@Override
	public String callbackUrl() {
		return frontendUrl + callbackPath.replace("{registration}", KeycloakRegistration.ID);
	}

	@Override
	public URI workerPage() {
		return URI.create(frontendUrl + workerPagePath);
	}

	@Override
	public URI loginPage() {
		return URI.create(frontendUrl + loginPagePath);
	}

	@Override
	public URI failedLoginPage() {
		return URI.create(frontendUrl + failedLoginPagePath);
	}
}
