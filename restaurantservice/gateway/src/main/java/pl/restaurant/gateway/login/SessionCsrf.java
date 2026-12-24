package pl.restaurant.gateway.login;

import org.springframework.http.ResponseCookie;
import org.springframework.security.config.web.server.ServerHttpSecurity.CsrfSpec;
import org.springframework.security.web.server.csrf.CookieServerCsrfTokenRepository;
import org.springframework.security.web.server.csrf.CsrfToken;
import org.springframework.security.web.server.csrf.CsrfWebFilter;
import org.springframework.security.web.server.csrf.ServerCsrfTokenRequestAttributeHandler;
import org.springframework.security.web.server.util.matcher.AndServerWebExchangeMatcher;
import org.springframework.security.web.server.util.matcher.ServerWebExchangeMatcher.MatchResult;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

/** CSRF protection for the requests a browser signs with the session cookie; without that cookie there is nothing to abuse. */
class SessionCsrf implements WebFilter {
	private final String sessionCookie;

	SessionCsrf(String sessionCookie) {
		this.sessionCookie = sessionCookie;
	}

	void configure(CsrfSpec csrf) {
		CookieServerCsrfTokenRepository cookies = CookieServerCsrfTokenRepository.withHttpOnlyFalse();
		cookies.setCookieCustomizer(SessionCsrf::protect);
		// The app sends the cookie's value as it is, not the masked one a rendered form would hold
		csrf.csrfTokenRepository(cookies)
				.csrfTokenRequestHandler(new ServerCsrfTokenRequestAttributeHandler())
				.requireCsrfProtectionMatcher(new AndServerWebExchangeMatcher(CsrfWebFilter.DEFAULT_CSRF_MATCHER,
						exchange -> hasSession(exchange) ? MatchResult.match() : MatchResult.notMatch()));
	}

	@Override
	public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
		return hasSession(exchange) ? sendToken(exchange).then(chain.filter(exchange)) : chain.filter(exchange);
	}

	private static Mono<CsrfToken> sendToken(ServerWebExchange exchange) {
		return exchange.getAttributeOrDefault(CsrfToken.class.getName(), Mono.empty());
	}

	private boolean hasSession(ServerWebExchange exchange) {
		return exchange.getRequest().getCookies().containsKey(sessionCookie);
	}

	private static void protect(ResponseCookie.ResponseCookieBuilder cookie) {
		cookie.secure(true).sameSite("Strict");
	}
}
