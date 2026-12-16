package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalClient;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrder;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrderRequest;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.payment.PaymentCallbackPolicy;
import pl.restaurant.orderservice.business.service.payment.PaypalServiceImpl;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PaypalServiceTest {
    private OnlineOrderService orderService;
    private PaypalClient paypalClient;
    private PaypalServiceImpl paypalService;
    private OnlineOrderEntity order;

    @BeforeEach
    void setUp() {
        orderService = mock(OnlineOrderService.class);
        paypalClient = mock(PaypalClient.class);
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
        PaymentCallbackPolicy callbacks = new PaymentCallbackPolicy() {
            @Override
            public String paypalSuccessUrl(String serviceUrl, Long orderId) {
                return serviceUrl + "/success/" + orderId;
            }

            @Override
            public String paypalCancelUrl(String serviceUrl, Long orderId) {
                return serviceUrl + "/cancel/" + orderId;
            }
        };
        paypalService = new PaypalServiceImpl(orderService, paypalClient, site, callbacks);
        order = new OnlineOrderEntity();
        order.setPrice(new BigDecimal("45.50"));
        when(orderService.getOrder(5L)).thenReturn(order);
        when(orderService.getOrderDescription(order)).thenReturn("Zamówienie");
    }

    @Test
    void createPaymentAsksPaypalForTheOrderAndStoresItsId() {
        PaypalOrderRequest expected = new PaypalOrderRequest("5", "Zamówienie", new BigDecimal("45.50"), "PLN",
                "https://shop.example.test/order/success/5", "https://shop.example.test/order/cancel/5");
        when(paypalClient.createOrder(expected)).thenReturn(new PaypalOrder("PAYPAL-1", "https://paypal.test/approve"));

        assertThat(paypalService.createPayment(5L)).isEqualTo("https://paypal.test/approve");
        verify(orderService).savePaypalOrderId(5L, "PAYPAL-1");
    }

    @Test
    void failedPaypalOrderStoresNothing() {
        when(paypalClient.createOrder(any())).thenThrow(new PaypalErrorException("rejected"));

        assertThatThrownBy(() -> paypalService.createPayment(5L)).isInstanceOf(PaypalErrorException.class);
        verify(orderService, never()).savePaypalOrderId(any(), any());
    }

    @Test
    void capturePaymentCapturesTheStoredPaypalOrder() {
        order.setPaypalOrderId("PAYPAL-1");
        when(paypalClient.captureOrder("PAYPAL-1")).thenReturn(true);

        assertThat(paypalService.capturePayment(5L)).isTrue();
    }

    @Test
    void captureWithoutStoredPaypalOrderFailsWithoutCallingPaypal() {
        assertThatThrownBy(() -> paypalService.capturePayment(5L)).isInstanceOf(PaypalErrorException.class);
        verify(paypalClient, never()).captureOrder(anyString());
    }
}
