package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.mock.http.client.MockClientHttpResponse;
import org.springframework.web.client.HttpClientErrorException;
import pl.restaurant.orderservice.business.exception.DishRefusalHandler;
import pl.restaurant.orderservice.business.exception.SupplyErrorException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DishRefusalHandlerTest {
    private final DishRefusalHandler handler = new DishRefusalHandler();

    @Test
    void menuRefusalBecomesSupplyErrorWithItsMessage() {
        assertThatThrownBy(() -> handle("{\"message\":\"Pierogi ruskie skończył się. Proszę wybrać inny posiłek\"}"))
                .isInstanceOf(SupplyErrorException.class)
                .hasMessage("Pierogi ruskie skończył się. Proszę wybrać inny posiłek");
    }

    @Test
    void aRefusedDishKeepsItsPlaceInTheOrder() {
        assertThatThrownBy(() -> handle("{\"orders[1].dishId\":\"errors.dish.soldOut\"}"))
                .isInstanceOfSatisfying(SupplyErrorException.class, ex ->
                        assertThat(ex.getErrors()).isEqualTo(Map.of("orders[1].dishId", "errors.dish.soldOut")));
    }

    @Test
    void bodyWithAnUnknownPropertyIsNotReadAsSupplyError() {
        assertThatThrownBy(() -> handle("{\"ingredientName\":\"x\"}")).isInstanceOf(HttpClientErrorException.BadRequest.class);
    }

    private void handle(String body) throws IOException {
        handler.handle(new MockClientHttpRequest(), new MockClientHttpResponse(body.getBytes(StandardCharsets.UTF_8),
                HttpStatus.BAD_REQUEST));
    }
}
