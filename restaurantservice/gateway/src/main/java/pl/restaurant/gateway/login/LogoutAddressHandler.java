package pl.restaurant.gateway.login;

import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.oidc.web.server.logout.OidcClientInitiatedServerLogoutSuccessHandler;
import org.springframework.security.oauth2.client.registration.ReactiveClientRegistrationRepository;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.server.WebFilterExchange;
import org.springframework.security.web.server.authentication.logout.ServerLogoutSuccessHandler;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.net.URI;

/** Answers a logout with the address the page has to open next, since a script cannot follow a redirect to Keycloak. */
class LogoutAddressHandler implements ServerLogoutSuccessHandler {
	private final OidcClientInitiatedServerLogoutSuccessHandler keycloakLogout;
	private final URI loginPage;

	LogoutAddressHandler(ReactiveClientRegistrationRepository registrations, URI loginPage) {
		this.keycloakLogout = new OidcClientInitiatedServerLogoutSuccessHandler(registrations);
		this.keycloakLogout.setPostLogoutRedirectUri(loginPage.toString());
		this.keycloakLogout.setRedirectStrategy(LogoutAddressHandler::answer);
		this.loginPage = loginPage;
	}

	@Override
	public Mono<Void> onLogoutSuccess(WebFilterExchange exchange, Authentication authentication) {
		return authentication.getPrincipal() instanceof OidcUser
				? keycloakLogout.onLogoutSuccess(exchange, authentication)
				: answer(exchange.getExchange(), loginPage);
	}

	private static Mono<Void> answer(ServerWebExchange exchange, URI address) {
		return Mono.fromRunnable(() -> {
			ServerHttpResponse response = exchange.getResponse();
			response.setStatusCode(HttpStatus.NO_CONTENT);
			response.getHeaders().setLocation(address);
		});
	}
}
