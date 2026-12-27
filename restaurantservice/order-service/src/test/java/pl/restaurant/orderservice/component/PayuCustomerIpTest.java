package pl.restaurant.orderservice.component;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.orderservice.api.response.payu.Payload;
import pl.restaurant.orderservice.business.service.client.payu.PayuClient;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@SpringBootTest(webEnvironment = RANDOM_PORT)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("test")
class PayuCustomerIpTest extends PostgresTest {
    @LocalServerPort
    private int port;

    @MockitoBean
    private OnlineOrderService orderService;

    @MockitoBean
    private PayuClient payuClient;

    @Test
    void payuGetsTheBuyersAddressTheGatewayForwardedAndNotOneTheBuyerPrependedThemselves() throws Exception {
        OnlineOrderEntity order = new OnlineOrderEntity();
        order.setPrice(new BigDecimal("45.50"));
        order.setMeals(Set.of());
        when(orderService.getOrderToPay(5L, "secret")).thenReturn(order);
        when(orderService.getOrderDescription(any())).thenReturn("Zamówienie");
        when(payuClient.createOrder(any())).thenReturn("https://secure.snd.payu.com/pay/?orderId=ABC");

        assertThat(customerIpFor(null)).isEqualTo("127.0.0.1");
        assertThat(customerIpFor("203.0.113.7")).isEqualTo("203.0.113.7");
        assertThat(customerIpFor("198.51.100.1, 203.0.113.7")).isEqualTo("203.0.113.7");
    }

    private String customerIpFor(String forwardedFor) throws Exception {
        clearInvocations(payuClient);
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/pay/payu/5"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("""
                        {"secret":"secret"}"""));
        if (forwardedFor != null) {
            request.header("X-Forwarded-For", forwardedFor);
        }
        HttpResponse<String> response = HttpClient.newHttpClient().send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).isEqualTo(200);
        ArgumentCaptor<Payload> payload = ArgumentCaptor.forClass(Payload.class);
        verify(payuClient).createOrder(payload.capture());
        return payload.getValue().getCustomerIp();
    }
}
