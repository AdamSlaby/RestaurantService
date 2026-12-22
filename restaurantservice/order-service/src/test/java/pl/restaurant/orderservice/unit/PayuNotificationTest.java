package pl.restaurant.orderservice.unit;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.util.DigestUtils;
import pl.restaurant.orderservice.business.exception.InvalidPayuNotificationException;
import pl.restaurant.orderservice.business.exception.InvalidPayuSignatureException;
import pl.restaurant.orderservice.business.exception.OrderNotFoundException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.client.payu.Md5PayuSignatureVerifier;
import pl.restaurant.orderservice.business.service.client.payu.PayuClient;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.payment.PayuServiceImpl;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PayuNotificationTest {
    private static final String SECOND_KEY = "test-second-key";
    private static final String NOTIFY_URL = "https://example.test/pay/payu/notify?id=";

    private OnlineOrderService orderService;
    private PayuServiceImpl payuService;

    @BeforeEach
    void setUp() {
        orderService = mock(OnlineOrderService.class);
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
        payuService = new PayuServiceImpl(orderService, new JsonMapper(), site, new TestCallbackPolicy(),
                mock(PayuClient.class), new Md5PayuSignatureVerifier(TestPayuPolicy.withSecondKey(SECOND_KEY)),
                TestPaymentTerms.inEuroWithinAQuarterOfAnHour());
    }

    @Test
    void completedNotificationMarksUnpaidOrderAsPaid() {
        orderInDatabase(5L, false);
        String body = notification("COMPLETED", 5L);
        payuService.handleNotification(bytes(body), signatureFor(body), 5L);
        verify(orderService).changePaymentStatus(5L);
    }

    @Test
    void repeatedCompletedNotificationChangesNothing() {
        orderInDatabase(5L, true);
        String body = notification("COMPLETED", 5L);
        payuService.handleNotification(bytes(body), signatureFor(body), 5L);
        verify(orderService, never()).changePaymentStatus(anyLong());
    }

    @Test
    void canceledNotificationRollsBackUnpaidOrder() {
        orderInDatabase(5L, false);
        String body = notification("CANCELED", 5L);
        payuService.handleNotification(bytes(body), signatureFor(body), 5L);
        verify(orderService).rollbackOrder(5L);
    }

    @Test
    void canceledNotificationForPaidOrderChangesNothing() {
        orderInDatabase(5L, true);
        String body = notification("CANCELED", 5L);
        payuService.handleNotification(bytes(body), signatureFor(body), 5L);
        verify(orderService, never()).rollbackOrder(anyLong());
    }

    @Test
    void repeatedCanceledNotificationForDeletedOrderIsAccepted() {
        when(orderService.getOrder(5L)).thenThrow(new OrderNotFoundException());
        String body = notification("CANCELED", 5L);
        payuService.handleNotification(bytes(body), signatureFor(body), 5L);
        verify(orderService, never()).rollbackOrder(anyLong());
    }

    @Test
    void pendingNotificationChangesNothing() {
        orderInDatabase(5L, false);
        String body = notification("PENDING", 5L);
        payuService.handleNotification(bytes(body), signatureFor(body), 5L);
        verify(orderService, never()).changePaymentStatus(anyLong());
        verify(orderService, never()).rollbackOrder(anyLong());
    }

    @Test
    void signatureInUpperCaseIsAccepted() {
        orderInDatabase(5L, false);
        String body = notification("COMPLETED", 5L);
        String header = "sender=checkout;signature="
                + DigestUtils.md5DigestAsHex(bytes(body + SECOND_KEY)).toUpperCase() + ";algorithm=MD5;content=DOCUMENT";
        payuService.handleNotification(bytes(body), header, 5L);
        verify(orderService).changePaymentStatus(5L);
    }

    @Test
    void missingSignatureIsRejected() {
        String body = notification("COMPLETED", 5L);
        assertThatThrownBy(() -> payuService.handleNotification(bytes(body), null, 5L))
                .isInstanceOf(InvalidPayuSignatureException.class);
        verify(orderService, never()).changePaymentStatus(anyLong());
    }

    @Test
    void wrongSignatureIsRejected() {
        String body = notification("COMPLETED", 5L);
        String header = "sender=checkout;signature=" + DigestUtils.md5DigestAsHex(bytes(body + "wrong-key"))
                + ";algorithm=MD5;content=DOCUMENT";
        assertThatThrownBy(() -> payuService.handleNotification(bytes(body), header, 5L))
                .isInstanceOf(InvalidPayuSignatureException.class);
        verify(orderService, never()).changePaymentStatus(anyLong());
    }

    @Test
    void signatureOfAnotherBodyIsRejected() {
        String header = signatureFor(notification("CANCELED", 5L));
        String body = notification("COMPLETED", 5L);
        assertThatThrownBy(() -> payuService.handleNotification(bytes(body), header, 5L))
                .isInstanceOf(InvalidPayuSignatureException.class);
    }

    @Test
    void otherAlgorithmIsRejected() {
        String body = notification("COMPLETED", 5L);
        String header = signatureFor(body).replace("algorithm=MD5", "algorithm=SHA-256");
        assertThatThrownBy(() -> payuService.handleNotification(bytes(body), header, 5L))
                .isInstanceOf(InvalidPayuSignatureException.class);
    }

    @Test
    void signedNotificationForAnotherOrderIsRejected() {
        String body = notification("COMPLETED", 7L);
        assertThatThrownBy(() -> payuService.handleNotification(bytes(body), signatureFor(body), 5L))
                .isInstanceOf(InvalidPayuNotificationException.class);
        verify(orderService, never()).changePaymentStatus(anyLong());
    }

    @Test
    void signedNotificationWithoutOrderIsRejected() {
        String body = "{\"localReceiptDateTime\":\"2026-12-15T12:00:00.000+01:00\"}";
        assertThatThrownBy(() -> payuService.handleNotification(bytes(body), signatureFor(body), 5L))
                .isInstanceOf(InvalidPayuNotificationException.class);
    }

    @Test
    void signedBodyThatIsNotJsonIsRejected() {
        String body = "not json";
        assertThatThrownBy(() -> payuService.handleNotification(bytes(body), signatureFor(body), 5L))
                .isInstanceOf(InvalidPayuNotificationException.class);
    }

    private void orderInDatabase(Long orderId, boolean paid) {
        OnlineOrderEntity order = new OnlineOrderEntity();
        order.setPaid(paid);
        when(orderService.getOrder(orderId)).thenReturn(order);
    }

    private static String notification(String status, Long orderId) {
        return "{\"order\":{\"orderId\":\"PAYU1\",\"notifyUrl\":\"" + NOTIFY_URL + orderId
                + "\",\"status\":\"" + status + "\"},\"properties\":[{\"name\":\"PAYMENT_ID\",\"value\":\"1\"}]}";
    }

    private static String signatureFor(String body) {
        return "sender=checkout;signature=" + DigestUtils.md5DigestAsHex(bytes(body + SECOND_KEY))
                + ";algorithm=MD5;content=DOCUMENT";
    }

    private static byte[] bytes(String text) {
        return text.getBytes(StandardCharsets.UTF_8);
    }
}
