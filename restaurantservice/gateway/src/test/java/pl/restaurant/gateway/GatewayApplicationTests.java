package pl.restaurant.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.cloud.gateway.handler.FilteringWebHandler;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.reactive.HandlerMapping;
import reactor.core.publisher.Flux;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;
import static org.springframework.cloud.gateway.support.ServerWebExchangeUtils.GATEWAY_ROUTE_ATTR;

@AutoConfigureWebTestClient
@SpringBootTest(webEnvironment = RANDOM_PORT, properties = "eureka.client.enabled=false")
class GatewayApplicationTests {
	@Autowired
	private WebTestClient client;
	@Autowired
	private List<HandlerMapping> handlerMappings;

	@Test
	void serviceApiDocsAreRoutedToTheService() {
		MockServerWebExchange exchange = MockServerWebExchange.from(MockServerHttpRequest.get("/v3/api-docs/restaurant"));
		Object handler = Flux.fromIterable(handlerMappings).concatMap(mapping -> mapping.getHandler(exchange)).next().block();
		assertThat(handler).isInstanceOf(FilteringWebHandler.class);
		assertThat(exchange.<Route>getAttribute(GATEWAY_ROUTE_ATTR).getId()).isEqualTo("openapi");
	}

	@Test
	void swaggerUiListsTheConfiguredServices() {
		client.get().uri("/v3/api-docs/swagger-config").exchange()
				.expectStatus().isOk()
				.expectBody().jsonPath("$.urls[*].name")
				.value(new ParameterizedTypeReference<List<String>>() {}, names -> assertThat(names)
						.containsExactlyInAnyOrder("restaurant", "employee", "news", "menu", "supply", "order"));
	}
}
