package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.util.CollectionUtils;
import org.springframework.web.client.RestClient;
import pl.restaurant.orderservice.api.response.payu.Payload;
import pl.restaurant.orderservice.business.exception.PayuErrorException;
import pl.restaurant.orderservice.business.service.client.payu.PayuRestClient;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class PayuRestClientTest {
    private static final String SANDBOX = "https://secure.snd.payu.com";

    private MockRestServiceServer server;
    private PayuRestClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl(SANDBOX);
        server = MockRestServiceServer.bindTo(builder).build();
        client = new PayuRestClient(TestPayuPolicy.withSecondKey("key"), builder.build());
    }

    @Test
    void createOrderSendsTheOrderAndReturnsTheRedirectFromThe302Answer() {
        expectToken();
        HttpHeaders location = new HttpHeaders();
        location.add("Location", "https://merch-prod.snd.payu.com/pay/?orderId=ABC");
        server.expect(requestTo(SANDBOX + "/api/v2_1/orders"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer token-1"))
                .andExpect(jsonPath("$.merchantPosId").value("pos-1"))
                .andExpect(jsonPath("$.notifyUrl").value("https://shop.example.test/notify?id=5"))
                .andExpect(jsonPath("$.totalAmount").value("4550"))
                .andRespond(withStatus(HttpStatus.FOUND).headers(location).contentType(MediaType.APPLICATION_JSON)
                        .body("""
                                {"status":{"statusCode":"SUCCESS"},
                                 "redirectUri":"https://merch-prod.snd.payu.com/pay/?orderId=ABC","orderId":"ABC"}
                                """));

        assertThat(client.createOrder(payload())).isEqualTo("https://merch-prod.snd.payu.com/pay/?orderId=ABC");
        server.verify();
    }

    @Test
    void answerWithoutRedirectFails() {
        expectToken();
        server.expect(requestTo(SANDBOX + "/api/v2_1/orders"))
                .andRespond(withSuccess("{\"status\":{\"statusCode\":\"SUCCESS\"},\"orderId\":\"ABC\"}",
                        MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> client.createOrder(payload())).isInstanceOf(PayuErrorException.class);
    }

    @Test
    void refusedTokenFails() {
        server.expect(requestTo(SANDBOX + "/pl/standard/user/oauth/authorize"))
                .andRespond(withStatus(HttpStatus.UNAUTHORIZED));

        assertThatThrownBy(() -> client.createOrder(payload())).isInstanceOf(PayuErrorException.class);
    }

    private void expectToken() {
        server.expect(requestTo(SANDBOX + "/pl/standard/user/oauth/authorize"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_FORM_URLENCODED))
                .andExpect(content().formData(CollectionUtils.toMultiValueMap(Map.of(
                        "grant_type", List.of("client_credentials"),
                        "client_id", List.of("client-1"),
                        "client_secret", List.of("secret-1")))))
                .andRespond(withSuccess("{\"access_token\":\"token-1\",\"token_type\":\"bearer\",\"expires_in\":43199}",
                        MediaType.APPLICATION_JSON));
    }

    private static Payload payload() {
        Payload payload = new Payload();
        payload.setNotifyUrl("https://shop.example.test/notify?id=5");
        payload.setTotalAmount("4550");
        return payload;
    }
}
