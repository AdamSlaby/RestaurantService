package pl.restaurant.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.test.web.reactive.server.WebTestClient;

import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@AutoConfigureWebTestClient
@SpringBootTest(webEnvironment = RANDOM_PORT, properties = {"eureka.client.enabled=false",
		"FRONTEND_ORIGIN=https://restaurant.example"})
class CorsOriginFromEnvironmentTest {
	@Autowired
	private WebTestClient client;

	@Test
	void theOriginFromTheEnvironmentReplacesTheLocalOne() {
		client.options().uri("/news/list/info").header("Origin", "https://restaurant.example")
				.header("Access-Control-Request-Method", "GET").exchange()
				.expectStatus().isOk()
				.expectHeader().valueEquals("Access-Control-Allow-Origin", "https://restaurant.example");
		client.options().uri("/news/list/info").header("Origin", "http://localhost:4200")
				.header("Access-Control-Request-Method", "GET").exchange()
				.expectStatus().isForbidden();
	}
}
