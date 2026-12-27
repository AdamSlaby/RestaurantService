package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import pl.restaurant.orderservice.business.exception.OrderNotFoundException;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalClient;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrder;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrderRequest;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.payment.PaypalServiceImpl;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PaypalServiceTest {
    private static final String KEY = "0b4c6f5e-8a1d-4f3b-9e2a-7c5d1e0f9a3b";
    private static final String SECRET = "6a0d9c1e-2f47-4b8a-8d15-3e7b9c0a4f62";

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
        paypalService = new PaypalServiceImpl(orderService, paypalClient, site, new TestCallbackPolicy(),
                TestPaymentTerms.inEuroWithinAQuarterOfAnHour());
        order = new OnlineOrderEntity();
        order.setPrice(new BigDecimal("45.50"));
        when(orderService.getOrder(5L)).thenReturn(order);
        when(orderService.getOrderToPay(5L, SECRET)).thenReturn(order);
        when(orderService.getOrderDescription(order)).thenReturn("Zamówienie");
    }

    @Test
    void createPaymentSendsOurUrlsWithAFreshKeyAndStoresIt() {
        when(paypalClient.createOrder(any())).thenReturn(new PaypalOrder("PAYPAL-1", "https://paypal.test/approve"));

        assertThat(paypalService.createPayment(5L, SECRET)).isEqualTo("https://paypal.test/approve");

        ArgumentCaptor<PaypalOrderRequest> request = ArgumentCaptor.forClass(PaypalOrderRequest.class);
        verify(paypalClient).createOrder(request.capture());
        ArgumentCaptor<String> key = ArgumentCaptor.forClass(String.class);
        verify(orderService).savePaypalPayment(eq(5L), eq("PAYPAL-1"), key.capture());
        assertThat(key.getValue()).hasSize(36);
        assertThat(request.getValue()).isEqualTo(new PaypalOrderRequest("5", "Zamówienie", new BigDecimal("45.50"),
                "EUR", "https://shop.example.test/order/success/5/" + key.getValue(),
                "https://shop.example.test/order/cancel/5/" + key.getValue()));
    }

    @Test
    void eachPaymentGetsItsOwnKey() {
        when(paypalClient.createOrder(any())).thenReturn(new PaypalOrder("PAYPAL-1", "https://paypal.test/approve"));
        paypalService.createPayment(5L, SECRET);
        paypalService.createPayment(5L, SECRET);

        ArgumentCaptor<String> keys = ArgumentCaptor.forClass(String.class);
        verify(orderService, times(2)).savePaypalPayment(eq(5L), eq("PAYPAL-1"), keys.capture());
        assertThat(keys.getAllValues().get(0)).isNotEqualTo(keys.getAllValues().get(1));
    }

    @Test
    void failedPaypalOrderStoresNothing() {
        when(paypalClient.createOrder(any())).thenThrow(new PaypalErrorException("rejected"));

        assertThatThrownBy(() -> paypalService.createPayment(5L, SECRET)).isInstanceOf(PaypalErrorException.class);
        verify(orderService, never()).savePaypalPayment(any(), any(), any());
    }

    @Test
    void completedCaptureWithTheRightKeyMarksTheOrderPaid() {
        storedPayment();
        when(paypalClient.captureOrder("PAYPAL-1")).thenReturn(true);

        paypalService.completePayment(5L, KEY);

        verify(orderService).changePaymentStatus(5L);
        verify(orderService, never()).rollbackOrder(anyLong());
    }

    @Test
    void uncompletedCaptureWithTheRightKeyRollsTheOrderBack() {
        storedPayment();
        when(paypalClient.captureOrder("PAYPAL-1")).thenReturn(false);

        paypalService.completePayment(5L, KEY);

        verify(orderService).rollbackOrder(5L);
        verify(orderService, never()).changePaymentStatus(anyLong());
    }

    @Test
    void successWithAWrongOrMissingKeyChangesNothing() {
        storedPayment();

        paypalService.completePayment(5L, "wrong-key");
        paypalService.completePayment(5L, null);

        verify(paypalClient, never()).captureOrder(anyString());
        verify(orderService, never()).changePaymentStatus(anyLong());
        verify(orderService, never()).rollbackOrder(anyLong());
    }

    @Test
    void successForAnAlreadyPaidOrderChangesNothing() {
        storedPayment();
        order.setPaid(true);

        paypalService.completePayment(5L, KEY);

        verify(paypalClient, never()).captureOrder(anyString());
        verify(orderService, never()).changePaymentStatus(anyLong());
    }

    @Test
    void successForAnOrderWithoutPaypalPaymentChangesNothing() {
        paypalService.completePayment(5L, KEY);

        verify(paypalClient, never()).captureOrder(anyString());
        verify(orderService, never()).rollbackOrder(anyLong());
    }

    @Test
    void cancelWithTheRightKeyRollsTheOrderBack() {
        storedPayment();

        paypalService.cancelPayment(5L, KEY);

        verify(orderService).rollbackOrder(5L);
    }

    @Test
    void cancelWithAWrongOrMissingKeyChangesNothing() {
        storedPayment();

        paypalService.cancelPayment(5L, "wrong-key");
        paypalService.cancelPayment(5L, null);

        verify(orderService, never()).rollbackOrder(anyLong());
    }

    @Test
    void cancelForAPaidOrderChangesNothing() {
        storedPayment();
        order.setPaid(true);

        paypalService.cancelPayment(5L, KEY);

        verify(orderService, never()).rollbackOrder(anyLong());
    }

    @Test
    void callbackForAnUnknownOrderChangesNothing() {
        when(orderService.getOrder(9L)).thenThrow(new OrderNotFoundException());

        paypalService.cancelPayment(9L, KEY);
        paypalService.completePayment(9L, KEY);

        verify(orderService, never()).rollbackOrder(anyLong());
        verify(paypalClient, never()).captureOrder(anyString());
    }

    private void storedPayment() {
        order.setPaypalOrderId("PAYPAL-1");
        order.setPaymentKey(KEY);
    }
}
