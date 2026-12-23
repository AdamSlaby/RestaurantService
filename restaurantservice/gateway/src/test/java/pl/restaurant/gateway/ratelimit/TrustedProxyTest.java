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
@SpringBootTest(webEnvironment = RANDOM_PORT, properties = {"eureka.client.enabled=false", "app.rate-limit.trusted-proxies=1"})
class TrustedProxyTest {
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
	void behindATrustedProxyEveryClientAddressHasItsOwnLimit() {
		for (int i = 0; i < 3; i++) {
			mail("203.0.113.10").exchange().expectStatus().isOk();
		}

		mail("203.0.113.10").exchange().expectStatus().isEqualTo(429);
		mail("203.0.113.20").exchange().expectStatus().isOk();
	}

	private WebTestClient.RequestHeadersSpec<?> mail(String clientAddress) {
		return client.post().uri("/mail/").header("X-Forwarded-For", clientAddress)
				.contentType(MediaType.APPLICATION_JSON).bodyValue("{}");
	}
}
