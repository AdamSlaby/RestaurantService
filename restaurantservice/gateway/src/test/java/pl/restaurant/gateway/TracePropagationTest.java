package pl.restaurant.gateway;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@AutoConfigureWebTestClient
@SpringBootTest(webEnvironment = RANDOM_PORT, properties = "eureka.client.enabled=false")
class TracePropagationTest {
	private static final AtomicReference<String> RECEIVED = new AtomicReference<>();
	private static final AtomicReference<String> FORWARDED_FOR = new AtomicReference<>();
	private static HttpServer downstream;

	@Autowired
	private WebTestClient client;

	@BeforeAll
	static void startDownstream() throws IOException {
		downstream = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
		downstream.createContext("/", exchange -> {
			RECEIVED.set(exchange.getRequestHeaders().getFirst("traceparent"));
			FORWARDED_FOR.set(exchange.getRequestHeaders().getFirst("X-Forwarded-For"));
			exchange.sendResponseHeaders(200, -1);
			exchange.close();
		});
		downstream.start();
	}

	@AfterAll
	static void stopDownstream() {
		downstream.stop(0);
	}

	@DynamicPropertySource
	static void route(DynamicPropertyRegistry registry) {
		registry.add("spring.cloud.gateway.server.webflux.routes[0].id", () -> "downstream");
		registry.add("spring.cloud.gateway.server.webflux.routes[0].uri", () -> "http://127.0.0.1:" + downstream.getAddress().getPort());
		registry.add("spring.cloud.gateway.server.webflux.routes[0].predicates[0]", () -> "Path=/downstream/**");
	}

	@Test
	void anIncomingTraceIsPassedOnToTheService() {
		client.get().uri("/downstream/meal/best").header("traceparent", "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01")
				.exchange().expectStatus().isOk();

		assertThat(RECEIVED.get()).startsWith("00-0af7651916cd43dd8448eb211c80319c-").doesNotContain("b7ad6b7169203331");
	}

	@Test
	void theServiceLearnsTheClientAddressFromTheGatewayAndNotFromTheClient() {
		client.get().uri("/downstream/pay/payu/5").exchange().expectStatus().isOk();
		String plain = FORWARDED_FOR.get();
		client.get().uri("/downstream/pay/payu/5").header("X-Forwarded-For", "198.51.100.1").exchange().expectStatus().isOk();

		assertThat(plain).isEqualTo("127.0.0.1");
		assertThat(FORWARDED_FOR.get()).isEqualTo("127.0.0.1");
	}

	@Test
	void aRequestWithoutATraceStartsOneAtTheGateway() {
		client.get().uri("/downstream/meal/best").exchange().expectStatus().isOk();

		assertThat(RECEIVED.get()).matches("00-[0-9a-f]{32}-[0-9a-f]{16}-0[01]");
	}
}
