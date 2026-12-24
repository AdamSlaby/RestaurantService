package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.api.request.OnlineOrder;
import pl.restaurant.orderservice.api.response.ActiveOrder;
import pl.restaurant.orderservice.api.response.OnlineOrderInfo;
import pl.restaurant.orderservice.api.response.chart.ChartName;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.api.response.chart.PeriodType;
import pl.restaurant.orderservice.data.entity.PaymentMethod;
import tools.jackson.databind.exc.InvalidFormatException;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EnumNamesJsonTest {
    private final JsonMapper mapper = JsonMapper.builder().build();

    @Test
    void chartOptionsAreReadByTheirConstantNames() {
        GenerateChartOptions options = mapper.readValue("""
                {"periodType":"MONTH","chartName":"SOLD_DISH_INCOME","orderType":"RESTAURANT"}""", GenerateChartOptions.class);

        assertThat(options.getPeriodType()).isEqualTo(PeriodType.MONTH);
        assertThat(options.getChartName()).isEqualTo(ChartName.SOLD_DISH_INCOME);
        assertThat(options.getOrderType()).isEqualTo(OrderType.RESTAURANT);
    }

    @Test
    void aPaymentMethodTravelsByItsConstantName() {
        OnlineOrder order = mapper.readValue("{\"paymentMethod\":\"CASH\"}", OnlineOrder.class);

        assertThat(order.getPaymentMethod()).isEqualTo(PaymentMethod.CASH);
        assertThat(mapper.writeValueAsString(OnlineOrderInfo.builder().paymentMethod(PaymentMethod.PAYU).build()))
                .contains("\"paymentMethod\":\"PAYU\"");
    }

    @Test
    void anActiveOrderNamesItsTypeByTheConstantName() {
        assertThat(mapper.writeValueAsString(ActiveOrder.builder().orderType(OrderType.RESTAURANT).build()))
                .contains("\"orderType\":\"RESTAURANT\"");
    }

    @Test
    void aPolishLabelIsRefused() {
        assertThatThrownBy(() -> mapper.readValue("{\"paymentMethod\":\"Gotówka\"}", OnlineOrder.class))
                .isInstanceOf(InvalidFormatException.class);
    }
}
