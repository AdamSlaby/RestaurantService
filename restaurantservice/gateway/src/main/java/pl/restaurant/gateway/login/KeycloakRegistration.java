package pl.restaurant.gateway.login;

import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.oidc.IdTokenClaimNames;
import org.springframework.security.oauth2.core.oidc.OidcScopes;

import java.util.Map;

final class KeycloakRegistration {
	static final String ID = "keycloak";

	private static final String PROTOCOL = "/protocol/openid-connect";

	private KeycloakRegistration() {
	}

	// Written out instead of discovered, so the gateway also starts while Keycloak is down
	static ClientRegistration of(LoginPolicy policy) {
		String browserSide = policy.issuer() + PROTOCOL;
		String serverSide = policy.realmUrl() + PROTOCOL;
		return ClientRegistration.withRegistrationId(ID)
				.clientId(policy.clientId())
				.clientSecret(policy.clientSecret())
				.authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
				.scope(OidcScopes.OPENID, OidcScopes.PROFILE)
				.redirectUri(policy.callbackUrl())
				.issuerUri(policy.issuer())
				.authorizationUri(browserSide + "/auth")
				.tokenUri(serverSide + "/token")
				.jwkSetUri(serverSide + "/certs")
				.userNameAttributeName(IdTokenClaimNames.SUB)
				.providerConfigurationMetadata(Map.of("end_session_endpoint", browserSide + "/logout"))
				.build();
	}
}
