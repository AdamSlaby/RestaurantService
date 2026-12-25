package pl.restaurant.orderservice.component;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.orderservice.api.response.DeliveryTerms;
import pl.restaurant.orderservice.business.service.client.MenuServiceClient;
import pl.restaurant.orderservice.business.service.client.RestaurantServiceClient;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakClient;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalClient;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrder;
import pl.restaurant.orderservice.business.service.client.payu.PayuClient;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@SpringBootTest(webEnvironment = RANDOM_PORT)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("test")
class PaymentStartTest extends PostgresTest {
    private static final String PAYU_PAGE = "https://secure.snd.payu.com/pay/?orderId=ABC";
    private static final String PAYPAL_PAGE = "https://www.sandbox.paypal.com/checkoutnow?token=ABC";
    private static final String ORDER = """
            {"restaurantId":1,"name":"Jan","surname":"Kowalski","email":"jan@example.com","phoneNr":"600700800",
            "address":{"city":"Wroclaw","street":"Krotka","houseNr":"5","flatNr":"2","postcode":"50-001"},
            "paymentMethod":"PAYU","orders":[{"dishId":23,"name":"Pomidorowa","amount":1,"price":12.00}]}""";

    @LocalServerPort
    private int port;

    @MockitoBean
    private RabbitTemplate rabbitTemplate;

    @MockitoBean
    private RestaurantServiceClient restaurantClient;

    @MockitoBean
    private MenuServiceClient menuClient;

    @MockitoBean
    private KeycloakClient keycloakClient;

    @MockitoBean
    private PayuClient payuClient;

    @MockitoBean
    private PaypalClient paypalClient;

    private Integer orderId;
    private String secret;

    @BeforeEach
    void aReservedOrder() throws Exception {
        when(restaurantClient.isRestaurantExist(1L)).thenReturn(true);
        when(restaurantClient.getDeliveryTerms(1L)).thenReturn(new DeliveryTerms(BigDecimal.ZERO, BigDecimal.ZERO));
        when(keycloakClient.accessToken()).thenReturn("access");
        when(payuClient.createOrder(any())).thenReturn(PAYU_PAGE);
        when(paypalClient.createOrder(any())).thenReturn(new PaypalOrder("PAYPAL-1", PAYPAL_PAGE));

        String reserved = post("/reserve", ORDER).body();

        orderId = JsonPath.read(reserved, "$.orderId");
        secret = JsonPath.read(reserved, "$.secret");
    }

    @Test
    void theCustomerWhoReservedTheOrderCanStartItsPayment() throws Exception {
        assertThat(start("payu", orderId, secret).body()).isEqualTo(PAYU_PAGE);
        assertThat(start("paypal", orderId, secret).body()).isEqualTo(PAYPAL_PAGE);
    }

    @ParameterizedTest
    @ValueSource(strings = {"payu", "paypal"})
    void anotherOrdersPaymentLooksLikeAnUnknownOrderAndStartsNothing(String provider) throws Exception {
        HttpResponse<String> wrongSecret = start(provider, orderId, "6a0d9c1e-2f47-4b8a-8d15-3e7b9c0a4f62");
        HttpResponse<String> unknownOrder = start(provider, -1, secret);

        assertThat(wrongSecret.statusCode()).isEqualTo(404);
        assertThat(wrongSecret.body()).isEqualTo("{\"orderId\":\"errors.order.notFound\"}");
        assertThat(unknownOrder.statusCode()).isEqualTo(404);
        assertThat(unknownOrder.body()).isEqualTo(wrongSecret.body());
        verifyNoInteractions(payuClient, paypalClient);
    }

    @ParameterizedTest
    @ValueSource(strings = {"payu", "paypal"})
    void aStartWithoutTheSecretIsRefused(String provider) throws Exception {
        HttpResponse<String> response = post("/pay/" + provider + "/" + orderId, "{}");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).isEqualTo("{\"secret\":\"errors.payment.secretRequired\"}");
        verifyNoInteractions(payuClient, paypalClient);
    }

    @Test
    void anUnreadableOrderNumberIsNamedByItsParameter() throws Exception {
        HttpResponse<String> response = post("/pay/payu/abc", "{\"secret\":\"" + secret + "\"}");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).isEqualTo("{\"id\":\"errors.request.parameterInvalid\"}");
        verifyNoInteractions(payuClient);
    }

    private HttpResponse<String> start(String provider, Integer id, String givenSecret) throws Exception {
        return post("/pay/" + provider + "/" + id, "{\"secret\":\"" + givenSecret + "\"}");
    }

    private HttpResponse<String> post(String path, String body) throws Exception {
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }
}
