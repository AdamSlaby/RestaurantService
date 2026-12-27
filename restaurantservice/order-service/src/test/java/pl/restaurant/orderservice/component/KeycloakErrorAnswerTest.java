package pl.restaurant.orderservice.component;

import org.junit.jupiter.api.Test;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.orderservice.api.response.DeliveryTerms;
import pl.restaurant.orderservice.business.exception.KeycloakErrorException;
import pl.restaurant.orderservice.business.service.client.RestaurantServiceClient;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakClient;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@SpringBootTest(webEnvironment = RANDOM_PORT)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("test")
class KeycloakErrorAnswerTest extends PostgresTest {
    private static final String ORDER = """
            {"restaurantId":1,"name":"Jan","surname":"Kowalski","email":"jan@example.com","phoneNr":"600700800",
            "address":{"city":"Wroclaw","street":"Krotka","houseNr":"5","flatNr":"2","postcode":"50-001"},
            "paymentMethod":"CASH","orders":[{"dishId":23,"name":"Pomidorowa","amount":1,"price":12.00}]}""";

    @LocalServerPort
    private int port;

    @MockitoBean
    private RestaurantServiceClient restaurantClient;

    @MockitoBean
    private KeycloakClient keycloakClient;

    @Test
    void whenKeycloakRefusesTheServiceTokenTheOrderFailsAsAServerErrorWithoutTellingTheCustomerWhy() throws Exception {
        when(restaurantClient.isRestaurantExist(1L)).thenReturn(true);
        when(restaurantClient.getDeliveryTerms(1L)).thenReturn(new DeliveryTerms(BigDecimal.ZERO, BigDecimal.ZERO));
        when(keycloakClient.accessToken()).thenThrow(new KeycloakErrorException("Keycloak refused the service token"));

        HttpResponse<String> response = HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/reserve"))
                .header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(ORDER)).build(),
                HttpResponse.BodyHandlers.ofString());

        assertThat(response.statusCode()).isEqualTo(500);
        assertThat(response.body()).doesNotContainIgnoringCase("keycloak");
    }
}
