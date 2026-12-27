package pl.restaurant.gateway.login;

import com.nimbusds.jose.JOSEException;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseCookie;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.FluxExchangeResult;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.util.MultiValueMap;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@AutoConfigureWebTestClient
@SpringBootTest(webEnvironment = RANDOM_PORT, properties = {"eureka.client.enabled=false",
		"FRONTEND_ORIGIN=https://restaurant.example", "app.rate-limit.rules[0].method=GET",
		"app.rate-limit.rules[0].path=/not/limited", "app.rate-limit.rules[0].requests=1", "app.rate-limit.rules[0].window=1m"})
class KeycloakLoginTest {
	private static final String LOGIN_PAGE = "https://restaurant.example/login";
	private static final FakeKeycloak KEYCLOAK = startKeycloak();
	private static final HttpServer SERVICE = startService();
	private static volatile Headers received;

	@Autowired
	private WebTestClient client;

	@DynamicPropertySource
	static void addresses(DynamicPropertyRegistry registry) {
		registry.add("app.login.issuer", KEYCLOAK::realmUrl);
		registry.add("app.login.realm-url", KEYCLOAK::realmUrl);
		registry.add("spring.cloud.gateway.server.webflux.routes[0].id", () -> "service");
		registry.add("spring.cloud.gateway.server.webflux.routes[0].uri", () -> "http://127.0.0.1:" + SERVICE.getAddress().getPort());
		registry.add("spring.cloud.gateway.server.webflux.routes[0].predicates[0]", () -> "Path=/service/**");
	}

	@BeforeEach
	void forget() {
		KEYCLOAK.reset();
		received = null;
	}

	@AfterAll
	static void stop() {
		KEYCLOAK.stop();
		SERVICE.stop(0);
	}

	@Test
	void theLoginStartsOnKeycloaksPageAndComesBackThroughTheFrontend() {
		LoginStart start = startLogin();

		assertThat(start.address().toString()).startsWith(KEYCLOAK.realmUrl() + "/protocol/openid-connect/auth?");
		assertThat(start.parameter("response_type")).isEqualTo("code");
		assertThat(start.parameter("client_id")).isEqualTo("gateway");
		assertThat(start.parameter("redirect_uri")).isEqualTo("https://restaurant.example/api/login/oauth2/code/keycloak");
		assertThat(start.parameter("code_challenge_method")).isEqualTo("S256");
	}

	@Test
	void theSessionCookieIsKeptFromScriptsAndOtherSites() {
		ResponseCookie session = logIn().session();

		assertThat(session.isHttpOnly()).isTrue();
		assertThat(session.isSecure()).isTrue();
		assertThat(session.getSameSite()).isEqualToIgnoringCase("Lax");
	}

	@Test
	void aLoginOpensTheWorkerPageInANewSessionAndShowsTheBrowserNoToken() {
		LoginStart start = startLogin();
		FluxExchangeResult<String> answer = finishLogin(start);

		assertThat(answer.getResponseHeaders().getLocation()).isEqualTo(URI.create("https://restaurant.example/admin"));
		assertThat(session(answer).getValue()).isNotEqualTo(start.session().getValue());
		assertThat(answer.getResponseHeaders().toString()).doesNotContain("access-1", "refresh-1");
		assertThat(KEYCLOAK.tokenRequests().getFirst()).containsKey("code_verifier").containsEntry("code", "the-code");
	}

	@Test
	void aLoginThatThisBrowserDidNotStartIsRefused() {
		client.get().uri("/login/oauth2/code/keycloak?code=the-code&state=stolen").exchange()
				.expectStatus().isFound().expectHeader().location(LOGIN_PAGE + "?failed");

		assertThat(KEYCLOAK.tokenRequests()).isEmpty();
	}

	@Test
	void aLoginKeycloakRefusesGoesBackToTheLoginPage() {
		LoginStart start = startLogin();
		KEYCLOAK.refuseTokens();

		assertThat(finishLogin(start).getResponseHeaders().getLocation()).isEqualTo(URI.create(LOGIN_PAGE + "?failed"));
	}

	@Test
	void aServiceGetsTheTokenOfTheSessionButNoCookie() {
		Browser browser = logIn();

		browser.send(HttpMethod.GET).expectStatus().isOk();

		assertThat(received.get(HttpHeaders.AUTHORIZATION)).containsExactly("Bearer access-1");
		assertThat(received.get(HttpHeaders.COOKIE)).isNull();
	}

	@Test
	void twoSessionsOfOneEmployeeKeepTheirOwnTokens() {
		Browser first = logIn();
		logIn();

		first.send(HttpMethod.GET).expectStatus().isOk();

		assertThat(received.get(HttpHeaders.AUTHORIZATION)).containsExactly("Bearer access-1");
	}

	@Test
	void aTokenAboutToExpireIsRenewedBeforeTheServiceIsCalled() {
		KEYCLOAK.giveTokensOf(1);
		Browser browser = logIn();

		browser.send(HttpMethod.GET).expectStatus().isOk();

		assertThat(received.get(HttpHeaders.AUTHORIZATION)).containsExactly("Bearer access-2");
		assertThat(KEYCLOAK.tokenRequests().getLast()).containsEntry("grant_type", "refresh_token")
				.containsEntry("refresh_token", "refresh-1");
	}

	@Test
	void theSessionEndsWhenKeycloakNoLongerRenewsItsToken() {
		KEYCLOAK.giveTokensOf(1);
		Browser browser = logIn();
		KEYCLOAK.refuseTokens();

		browser.send(HttpMethod.GET).expectStatus().isOk().expectCookie().maxAge("SESSION", java.time.Duration.ZERO);
		assertThat(received.get(HttpHeaders.AUTHORIZATION)).isNull();

		int renewals = KEYCLOAK.tokenRequests().size();
		browser.send(HttpMethod.GET).expectStatus().isOk();
		assertThat(KEYCLOAK.tokenRequests()).hasSize(renewals);
	}

	@Test
	void aWriteOfASessionNeedsTheCsrfTokenInAHeader() {
		Browser browser = logIn();

		browser.send(HttpMethod.POST).expectStatus().isForbidden();
		browser.send(HttpMethod.POST, "X-XSRF-TOKEN", "guessed").expectStatus().isForbidden();
		assertThat(received).isNull();

		browser.send(HttpMethod.POST, "X-XSRF-TOKEN", browser.csrf()).expectStatus().isOk();
		assertThat(received.get(HttpHeaders.AUTHORIZATION)).containsExactly("Bearer access-1");
	}

	@Test
	void aVisitorWithoutASessionNeedsNoCsrfTokenAndGetsNoCookie() {
		client.post().uri("/service/reserve").exchange().expectStatus().isOk().expectHeader().doesNotExist(HttpHeaders.SET_COOKIE);
		client.get().uri("/service/meals").exchange().expectStatus().isOk().expectHeader().doesNotExist(HttpHeaders.SET_COOKIE);

		assertThat(received.get(HttpHeaders.AUTHORIZATION)).isNull();
	}

	@Test
	void theCachingAServiceAsksForIsKept() {
		client.get().uri("/service/image").exchange().expectHeader().valueEquals(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000");
	}

	@Test
	void aLogoutEndsTheSessionAndNamesKeycloaksLogoutPage() {
		Browser browser = logIn();

		URI next = browser.post("/logout", browser.csrf()).expectStatus().isNoContent().returnResult(Void.class).getResponseHeaders().getLocation();

		MultiValueMap<String, String> parameters = parametersOf(next);
		assertThat(next.toString()).startsWith(KEYCLOAK.realmUrl() + "/protocol/openid-connect/logout?");
		assertThat(parameters.getFirst("post_logout_redirect_uri")).isEqualTo(LOGIN_PAGE);
		assertThat(parameters.getFirst("id_token_hint")).isNotBlank();
		browser.send(HttpMethod.GET).expectStatus().isOk();
		assertThat(received.get(HttpHeaders.AUTHORIZATION)).isNull();
	}

	@Test
	void anotherSiteCannotLogAnEmployeeOut() {
		Browser browser = logIn();

		browser.post("/logout", null).expectStatus().isForbidden();

		browser.send(HttpMethod.GET).expectStatus().isOk();
		assertThat(received.get(HttpHeaders.AUTHORIZATION)).containsExactly("Bearer access-1");
	}

	@Test
	void aLogoutWithoutASessionNamesTheLoginPage() {
		client.post().uri("/logout").exchange().expectStatus().isNoContent().expectHeader().location(LOGIN_PAGE);
	}

	private Browser logIn() {
		return new Browser(session(finishLogin(startLogin())));
	}

	private LoginStart startLogin() {
		FluxExchangeResult<String> answer = client.get().uri("/oauth2/authorization/keycloak").exchange()
				.expectStatus().isFound().returnResult(String.class);
		LoginStart start = new LoginStart(answer.getResponseHeaders().getLocation(), session(answer));
		KEYCLOAK.expectNonce(start.parameter("nonce"));
		return start;
	}

	private FluxExchangeResult<String> finishLogin(LoginStart start) {
		return client.get().uri("/login/oauth2/code/keycloak?code=the-code&state={state}", start.parameter("state"))
				.cookie("SESSION", start.session().getValue()).exchange()
				.expectStatus().isFound().returnResult(String.class);
	}

	private static ResponseCookie session(FluxExchangeResult<?> answer) {
		return answer.getResponseCookies().getFirst("SESSION");
	}

	private static MultiValueMap<String, String> parametersOf(URI address) {
		return UriComponentsBuilder.fromUri(address).build().getQueryParams();
	}

	private static FakeKeycloak startKeycloak() {
		try {
			return new FakeKeycloak();
		} catch (IOException | JOSEException ex) {
			throw new IllegalStateException(ex);
		}
	}

	private static HttpServer startService() {
		try {
			HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
			server.createContext("/", exchange -> {
				received = exchange.getRequestHeaders();
				exchange.getRequestBody().readAllBytes();
				if (exchange.getRequestURI().getPath().endsWith("image")) {
					exchange.getResponseHeaders().set(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000");
				}
				exchange.sendResponseHeaders(200, -1);
				exchange.close();
			});
			server.start();
			return server;
		} catch (IOException ex) {
			throw new IllegalStateException(ex);
		}
	}

	private record LoginStart(URI address, ResponseCookie session) {
		private String parameter(String name) {
			return URLDecoder.decode(List.of(parametersOf(address).getFirst(name)).getFirst(), StandardCharsets.UTF_8);
		}
	}

	private final class Browser {
		private final ResponseCookie session;
		private String csrf;

		private Browser(ResponseCookie session) {
			this.session = session;
		}

		private ResponseCookie session() {
			return session;
		}

		private WebTestClient.ResponseSpec send(HttpMethod method, String... header) {
			WebTestClient.RequestBodySpec request = client.method(method).uri("/service/orders").cookie("SESSION", session.getValue());
			if (csrf != null) {
				request.cookie("XSRF-TOKEN", csrf);
			}
			if (header.length > 0) {
				request.header(header[0], header[1]);
			}
			return request.exchange();
		}

		private String csrf() {
			if (csrf == null) {
				csrf = send(HttpMethod.GET).returnResult(Void.class).getResponseCookies().getFirst("XSRF-TOKEN").getValue();
				received = null;
			}
			return csrf;
		}

		private WebTestClient.ResponseSpec post(String path, String token) {
			WebTestClient.RequestBodySpec request = client.post().uri(path).cookie("SESSION", session.getValue());
			if (token != null) {
				request.cookie("XSRF-TOKEN", token).header("X-XSRF-TOKEN", token);
			}
			return request.exchange();
		}
	}
}
