package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.orderservice.business.exception.IncorrectDataAdvice;
import pl.restaurant.orderservice.business.exception.InvalidOrderException;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;
import pl.restaurant.orderservice.business.exception.PayuErrorException;
import pl.restaurant.orderservice.business.exception.SupplyErrorException;

import java.util.Map;

import static java.util.Map.entry;
import static org.assertj.core.api.Assertions.assertThat;

class OrderErrorKeysTest {
    private final IncorrectDataAdvice advice = new IncorrectDataAdvice();

    @Test
    void refusedDishesAreNamedByTheirPathInTheRequest() {
        assertThat(advice.invalidOrderHandler(new InvalidOrderException("refused"))).containsOnlyKeys("orders");
        assertThat(advice.mealAlreadyAddedToMenuHandler(
                new SupplyErrorException(Map.of("orders[1].dishId", "errors.dish.soldOut"))))
                .containsOnlyKeys("orders[1].dishId");
    }

    @Test
    void theProvidersAnswerStaysOutOfTheReply() {
        assertThat(advice.payuErrorHandler(new PayuErrorException("401 from https://secure.payu.example")))
                .containsOnly(entry("payu", "errors.payment.payuFailed"));
        assertThat(advice.paypalErrorHandler(new PaypalErrorException("401 from https://api.paypal.example")))
                .containsOnly(entry("paypal", "errors.payment.paypalFailed"));
    }

    @Test
    void anUnreadablePeriodIsRefusedWithAMessageKey() {
        assertThat(advice.numberFormatHandler(new NumberFormatException("For input string: \"x\"")))
                .containsOnly(entry("period", "errors.statistics.periodInvalid"));
    }
}
