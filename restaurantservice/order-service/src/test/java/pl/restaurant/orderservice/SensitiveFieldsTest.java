package pl.restaurant.orderservice;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.check.SensitiveFieldsCheck;
import pl.restaurant.logging.masking.PayloadMasker;
import pl.restaurant.orderservice.api.request.Address;
import pl.restaurant.orderservice.api.request.KeycloakResponse;
import pl.restaurant.orderservice.api.request.OnlineOrder;
import pl.restaurant.orderservice.api.request.payu.PayuAuthResponse;
import pl.restaurant.orderservice.api.response.RestaurantShortInfo;
import pl.restaurant.testdatabase.PostgresTest;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class SensitiveFieldsTest extends PostgresTest {
    @Autowired
    private PayloadLoggingPolicy policy;

    @Autowired
    private PayloadMasker masker;

    @Test
    void everyFieldOfALoggedTypeThatLooksPersonalIsMaskedOrAllowed() {
        SensitiveFieldsCheck.inPackages("pl.restaurant.orderservice.api.request", "pl.restaurant.orderservice.api.response",
                        "pl.restaurant.orderservice.business.service.client")
                .allowing(RestaurantShortInfo.class, "city", "street")
                .allowing(KeycloakResponse.class, "token_type")
                .allowing(PayuAuthResponse.class, "token_type")
                .assertMaskedBy(policy);
    }

    @Test
    void anOnlineOrderIsLoggedWithTheCustomersContactDataAndAddressMasked() {
        OnlineOrder order = new OnlineOrder();
        order.setRestaurantId(1L);
        order.setName("Jan");
        order.setSurname("Kowalski");
        order.setEmail("jan@example.com");
        order.setPhoneNr("600700800");
        order.setAddress(new Address("Wrocław", "Krótka", "5", "2", "50-001"));

        assertThat(masker.mask(order)).contains("\"name\":\"Jan\"", "\"surname\":\"Kowalski\"", "\"email\":\"***\"",
                        "\"phoneNr\":\"***\"", "\"address\":\"***\"")
                .doesNotContain("jan@example.com", "600700800", "Wrocław", "50-001");
    }

    @Test
    void aRawPayuNotificationIsLoggedWithTheBuyersContactDataAndIpMasked() {
        String notification = """
                {"order":{"orderId":"WZHF5FFDRJ140731GUEST000P01","extOrderId":"12","customerIp":"192.168.1.10",
                "buyer":{"email":"jan@example.com","phone":"600700800","firstName":"Jan","lastName":"Kowalski"},
                "status":"COMPLETED"}}""";

        assertThat(masker.maskBody(notification.getBytes(StandardCharsets.UTF_8), "application/json"))
                .contains("\"email\":\"***\"", "\"phone\":\"***\"", "\"customerIp\":\"***\"", "\"firstName\":\"Jan\"",
                        "\"status\":\"COMPLETED\"")
                .doesNotContain("jan@example.com", "600700800", "192.168.1.10");
    }

    @Test
    void thePaypalCallbackUrlsWithTheirKeyAreMasked() {
        Map<String, Object> body = Map.of("purchase_units", List.of(Map.of("custom_id", "12")),
                "payment_source", Map.of("paypal", Map.of("experience_context", Map.of(
                        "return_url", "https://restaurant.example/pay/success?id=12&key=f3b1c2",
                        "cancel_url", "https://restaurant.example/pay/cancel?id=12&key=f3b1c2"))));

        assertThat(masker.mask(body)).contains("\"return_url\":\"***\"", "\"cancel_url\":\"***\"", "\"custom_id\":\"12\"")
                .doesNotContain("f3b1c2");
    }
}
