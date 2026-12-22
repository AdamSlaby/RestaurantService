package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.orderservice.api.mapper.PayuMapper;
import pl.restaurant.orderservice.api.response.payu.Payload;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;

import java.math.BigDecimal;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class PayuMapperTest {

    @Test
    void payloadUsesTheGivenUrls() {
        OnlineOrderEntity order = new OnlineOrderEntity();
        order.setPrice(new BigDecimal("45.50"));
        order.setMeals(Set.of());

        Payload payload = PayuMapper.mapOrderToPayload(order, "https://shop.example.test/notify?id=5",
                "https://shop.example.test", "Zamówienie", "203.0.113.7", "EUR");

        assertThat(payload.getNotifyUrl()).isEqualTo("https://shop.example.test/notify?id=5");
        assertThat(payload.getContinueUrl()).isEqualTo("https://shop.example.test");
        assertThat(payload.getTotalAmount()).isEqualTo("4550");
        assertThat(payload.getCustomerIp()).isEqualTo("203.0.113.7");
        assertThat(payload.getCurrencyCode()).isEqualTo("EUR");
    }
}
