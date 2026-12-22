package pl.restaurant.orderservice.unit;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import pl.restaurant.orderservice.api.response.payu.Payload;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.client.payu.PayuClient;
import pl.restaurant.orderservice.business.service.client.payu.PayuSignatureVerifier;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.payment.PayuServiceImpl;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;

import java.math.BigDecimal;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PayuPaymentTest {

    @Test
    void createPaymentSendsTheOrderWithOurUrlsAndReturnsTheRedirect() {
        OnlineOrderService orderService = mock(OnlineOrderService.class);
        PayuClient payuClient = mock(PayuClient.class);
        OnlineOrderEntity order = new OnlineOrderEntity();
        order.setPrice(new BigDecimal("45.50"));
        order.setMeals(Set.of());
        when(orderService.getOrder(5L)).thenReturn(order);
        when(orderService.getOrderDescription(order)).thenReturn("Zamówienie");
        when(payuClient.createOrder(any())).thenReturn("https://secure.snd.payu.com/pay/?orderId=ABC");
        SitePolicy site = new SitePolicy() {
            @Override
            public String orderServiceUrl() {
                return "https://shop.example.test/order";
            }

            @Override
            public String frontendUrl() {
                return "https://shop.example.test";
            }
        };
        PayuServiceImpl service = new PayuServiceImpl(orderService, new JsonMapper(), site,
                new TestCallbackPolicy(), payuClient, mock(PayuSignatureVerifier.class), TestPaymentTerms.inEuroWithinAQuarterOfAnHour());

        String redirect = service.createPayment(5L, "203.0.113.7");

        assertThat(redirect).isEqualTo("https://secure.snd.payu.com/pay/?orderId=ABC");
        ArgumentCaptor<Payload> payload = ArgumentCaptor.forClass(Payload.class);
        verify(payuClient).createOrder(payload.capture());
        assertThat(payload.getValue().getNotifyUrl()).isEqualTo("https://shop.example.test/order/notify/5");
        assertThat(payload.getValue().getContinueUrl()).isEqualTo("https://shop.example.test");
        assertThat(payload.getValue().getDescription()).isEqualTo("Zamówienie");
        assertThat(payload.getValue().getTotalAmount()).isEqualTo("4550");
        assertThat(payload.getValue().getCustomerIp()).isEqualTo("203.0.113.7");
        assertThat(payload.getValue().getCurrencyCode()).isEqualTo("EUR");
    }
}
