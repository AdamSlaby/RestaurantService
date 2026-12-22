package pl.restaurant.gateway.ratelimit;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

import java.io.IOException;

import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@AutoConfigureWebTestClient
@SpringBootTest(webEnvironment = RANDOM_PORT, properties = "eureka.client.enabled=false")
class RateLimitFilterTest {
	private static HttpServer downstream;

	@Autowired
	private WebTestClient client;

	@BeforeAll
	static void startDownstream() throws IOException {
		downstream = Downstream.start();
	}

	@AfterAll
	static void stopDownstream() {
		downstream.stop(0);
	}

	@DynamicPropertySource
	static void route(DynamicPropertyRegistry registry) {
		Downstream.routeEverythingTo(downstream, registry);
	}

	@Test
	void theContactFormIsRefusedAfterThreeMessagesWithTheWaitAndAReasonThePageCanShow() {
		for (int i = 0; i < 3; i++) {
			post("/mail/").exchange().expectStatus().isOk();
		}

		post("/mail/").exchange()
				.expectStatus().isEqualTo(429)
				.expectHeader().valueMatches("Retry-After", "[1-9][0-9]*")
				.expectHeader().contentType(MediaType.APPLICATION_JSON)
				.expectBody().jsonPath("$.error").isEqualTo("Zbyt wiele prób. Spróbuj ponownie za kilka minut.");
	}

	@Test
	void reservationsAreRefusedAfterFiveButOtherMethodsAndPathsStayOpen() {
		for (int i = 0; i < 5; i++) {
			post("/restaurant/reservation/").exchange().expectStatus().isOk();
		}

		post("/restaurant/reservation/").exchange().expectStatus().isEqualTo(429);
		client.get().uri("/restaurant/reservation/hours").exchange().expectStatus().isOk();
		post("/restaurant/new").exchange().expectStatus().isOk();
	}

	@Test
	void aForgedForwardedForHeaderDoesNotGetAroundTheLimitWithoutATrustedProxy() {
		for (int i = 0; i < 10; i++) {
			post("/order/reserve").header("X-Forwarded-For", "203.0.113." + i).exchange().expectStatus().isOk();
		}

		post("/order/reserve").header("X-Forwarded-For", "198.51.100.7").exchange().expectStatus().isEqualTo(429);
	}

	private WebTestClient.RequestHeadersSpec<?> post(String path) {
		return client.post().uri(path).contentType(MediaType.APPLICATION_JSON).bodyValue("{}");
	}
}
