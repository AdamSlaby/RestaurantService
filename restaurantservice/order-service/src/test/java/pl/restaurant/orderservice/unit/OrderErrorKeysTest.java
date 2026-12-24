package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.orderservice.business.exception.IncorrectDataAdvice;
import pl.restaurant.orderservice.business.exception.InvalidOrderException;
import pl.restaurant.orderservice.business.exception.SupplyErrorException;

import static org.assertj.core.api.Assertions.assertThat;

class OrderErrorKeysTest {
    private final IncorrectDataAdvice advice = new IncorrectDataAdvice();

    @Test
    void refusedDishesAreNamedByTheirPathInTheRequest() {
        assertThat(advice.invalidOrderHandler(new InvalidOrderException("refused"))).containsOnlyKeys("orders");
        assertThat(advice.mealAlreadyAddedToMenuHandler(new SupplyErrorException("refused"))).containsOnlyKeys("orders");
    }
}
