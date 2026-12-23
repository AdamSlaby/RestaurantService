package pl.restaurant.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.test.web.reactive.server.WebTestClient;

import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@AutoConfigureWebTestClient
@SpringBootTest(webEnvironment = RANDOM_PORT, properties = "eureka.client.enabled=false")
class CorsTest {
	@Autowired
	private WebTestClient client;

	@Test
	void theFrontendOriginMayCallTheApi() {
		preflight("http://localhost:4200").exchange()
				.expectStatus().isOk()
				.expectHeader().valueEquals("Access-Control-Allow-Origin", "http://localhost:4200");
	}

	@Test
	void anyOtherOriginIsRefused() {
		preflight("https://attacker.example").exchange()
				.expectStatus().isForbidden()
				.expectHeader().doesNotExist("Access-Control-Allow-Origin");
	}

	private WebTestClient.RequestHeadersSpec<?> preflight(String origin) {
		return client.options().uri("/news/list/info").header("Origin", origin)
				.header("Access-Control-Request-Method", "GET");
	}
}
