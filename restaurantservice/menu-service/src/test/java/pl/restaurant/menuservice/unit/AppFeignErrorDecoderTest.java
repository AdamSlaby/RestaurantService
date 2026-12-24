package pl.restaurant.menuservice.unit;

import feign.Request;
import feign.Response;
import org.junit.jupiter.api.Test;
import pl.restaurant.menuservice.business.exception.AppFeignErrorDecoder;
import pl.restaurant.menuservice.business.exception.SupplyErrorException;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AppFeignErrorDecoderTest {
    private final AppFeignErrorDecoder decoder = new AppFeignErrorDecoder();

    @Test
    void supplyRefusalBecomesSupplyErrorWithItsMessage() {
        assertThatThrownBy(() -> decoder.decode("SupplyServiceClient#updateSupplies", response(400,
                "{\"message\":\"Pierogi ruskie skończył się. Proszę wybrać inny posiłek\"}")))
                .isInstanceOf(SupplyErrorException.class)
                .hasMessage("Pierogi ruskie skończył się. Proszę wybrać inny posiłek");
    }

    @Test
    void aRefusedDishKeepsItsPlaceInTheOrder() {
        assertThatThrownBy(() -> decoder.decode("SupplyServiceClient#updateSupplies", response(400,
                "{\"orders[1].dishId\":\"errors.dish.soldOut\"}")))
                .isInstanceOfSatisfying(SupplyErrorException.class, ex ->
                        assertThat(ex.getErrors()).isEqualTo(Map.of("orders[1].dishId", "errors.dish.soldOut")));
    }

    @Test
    void bodyWithAnUnknownPropertyIsNotReadAsSupplyError() {
        Exception result = decoder.decode("SupplyServiceClient#updateSupplies", response(400, "{\"ingredientName\":\"x\"}"));

        assertThat(result).isNotInstanceOf(SupplyErrorException.class);
    }

    private static Response response(int status, String body) {
        Request request = Request.create(Request.HttpMethod.PUT, "http://supply/update/1", Map.of(), null,
                StandardCharsets.UTF_8, null);
        return Response.builder().status(status).reason("").request(request).headers(Map.of())
                .body(body, StandardCharsets.UTF_8).build();
    }
}
