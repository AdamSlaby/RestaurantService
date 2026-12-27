package pl.restaurant.gateway.login;

import org.springframework.security.oauth2.client.ClientAuthorizationException;
import org.springframework.security.oauth2.client.ClientAuthorizationRequiredException;
import org.springframework.security.oauth2.client.OAuth2AuthorizeRequest;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.ReactiveOAuth2AuthorizedClientManager;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebSession;
import reactor.core.publisher.Mono;

/** Ends the session once Keycloak no longer renews its token; the request then goes on as nobody's. */
class SessionEndingClientManager implements ReactiveOAuth2AuthorizedClientManager {
	private final ReactiveOAuth2AuthorizedClientManager delegate;

	SessionEndingClientManager(ReactiveOAuth2AuthorizedClientManager delegate) {
		this.delegate = delegate;
	}

	@Override
	public Mono<OAuth2AuthorizedClient> authorize(OAuth2AuthorizeRequest request) {
		return delegate.authorize(request)
				.onErrorResume(ClientAuthorizationException.class, refusal -> isOver(refusal) ? endSession() : Mono.error(refusal));
	}

	private static boolean isOver(ClientAuthorizationException refusal) {
		return refusal instanceof ClientAuthorizationRequiredException
				|| OAuth2ErrorCodes.INVALID_GRANT.equals(refusal.getError().getErrorCode());
	}

	private static Mono<OAuth2AuthorizedClient> endSession() {
		return Mono.deferContextual(context -> context.get(ServerWebExchange.class).getSession())
				.flatMap(WebSession::invalidate)
				.then(Mono.empty());
	}
}
