package pl.restaurant.gateway.login;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.SecurityWebFiltersOrder;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.client.ReactiveOAuth2AuthorizedClientManager;
import org.springframework.security.oauth2.client.registration.InMemoryReactiveClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.ReactiveClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultReactiveOAuth2AuthorizedClientManager;
import org.springframework.security.oauth2.client.web.server.ServerOAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.client.web.server.WebSessionServerOAuth2AuthorizedClientRepository;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.authentication.RedirectServerAuthenticationFailureHandler;
import org.springframework.security.web.server.authentication.RedirectServerAuthenticationSuccessHandler;
import org.springframework.security.web.server.authentication.logout.WebSessionServerLogoutHandler;
import org.springframework.security.web.server.savedrequest.NoOpServerRequestCache;

@Configuration(proxyBeanMethods = false)
@EnableWebFluxSecurity
@EnableConfigurationProperties(LoginProperties.class)
public class LoginConfiguration {
	@Bean
	ReactiveClientRegistrationRepository clientRegistrations(LoginPolicy policy) {
		return new InMemoryReactiveClientRegistrationRepository(KeycloakRegistration.of(policy));
	}

	// The default keeps one set of tokens per employee: a second login would replace the first one's
	@Bean
	ServerOAuth2AuthorizedClientRepository tokensOfTheSession() {
		return new WebSessionServerOAuth2AuthorizedClientRepository();
	}

	@Bean
	ReactiveOAuth2AuthorizedClientManager clientManager(ReactiveClientRegistrationRepository registrations,
			ServerOAuth2AuthorizedClientRepository tokens) {
		return new SessionEndingClientManager(new DefaultReactiveOAuth2AuthorizedClientManager(registrations, tokens));
	}

	@Bean
	SecurityWebFilterChain securityFilterChain(ServerHttpSecurity http, LoginPolicy policy,
			ReactiveClientRegistrationRepository registrations,
			@Value("${server.reactive.session.cookie.name}") String sessionCookie) {
		SessionCsrf sessionCsrf = new SessionCsrf(sessionCookie);
		return http
				// Who may call what is each service's own decision
				.authorizeExchange(exchanges -> exchanges.anyExchange().permitAll())
				.csrf(sessionCsrf::configure)
				.addFilterAfter(sessionCsrf, SecurityWebFiltersOrder.CSRF)
				.requestCache(cache -> cache.requestCache(NoOpServerRequestCache.getInstance()))
				.httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
				.formLogin(ServerHttpSecurity.FormLoginSpec::disable)
				.oauth2Login(login -> login
						.authenticationSuccessHandler(redirectToWorkerPage(policy))
						.authenticationFailureHandler(new RedirectServerAuthenticationFailureHandler(policy.failedLoginPage().toString())))
				.logout(logout -> logout
						.logoutHandler(handlers -> handlers.add(new WebSessionServerLogoutHandler()))
						.logoutSuccessHandler(new LogoutAddressHandler(registrations, policy.loginPage())))
				.build();
	}

	private static RedirectServerAuthenticationSuccessHandler redirectToWorkerPage(LoginPolicy policy) {
		RedirectServerAuthenticationSuccessHandler handler = new RedirectServerAuthenticationSuccessHandler(policy.workerPage().toString());
		handler.setRequestCache(NoOpServerRequestCache.getInstance());
		return handler;
	}
}
