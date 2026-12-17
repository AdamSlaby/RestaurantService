package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrder;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrderRequest;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalPolicy;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalRestClient;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.emptyString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.headerDoesNotExist;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class PaypalRestClientTest {
    private static final String SANDBOX = "https://api-m.sandbox.paypal.com";

    private static final PaypalOrderRequest REQUEST = new PaypalOrderRequest("5", "Zamówienie",
            new BigDecimal("45.5"), "PLN", "http://localhost:9992/pay/success?id=5",
            "http://localhost:9992/pay/cancel?id=5");

    private MockRestServiceServer server;
    private PaypalRestClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        client = new PaypalRestClient(policy(SANDBOX), builder);
    }

    @Test
    void createOrderSendsTheOrderAndReturnsThePayerActionLink() {
        expectToken();
        server.expect(requestTo(SANDBOX + "/v2/checkout/orders"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer access-token"))
                .andExpect(header("PayPal-Request-Id", not(emptyString())))
                .andExpect(jsonPath("$.intent").value("CAPTURE"))
                .andExpect(jsonPath("$.purchase_units[0].custom_id").value("5"))
                .andExpect(jsonPath("$.purchase_units[0].description").value("Zamówienie"))
                .andExpect(jsonPath("$.purchase_units[0].amount.currency_code").value("PLN"))
                .andExpect(jsonPath("$.purchase_units[0].amount.value").value("45.50"))
                .andExpect(jsonPath("$.payment_source.paypal.experience_context.return_url")
                        .value("http://localhost:9992/pay/success?id=5"))
                .andExpect(jsonPath("$.payment_source.paypal.experience_context.cancel_url")
                        .value("http://localhost:9992/pay/cancel?id=5"))
                .andExpect(jsonPath("$.payment_source.paypal.experience_context.user_action").value("PAY_NOW"))
                .andRespond(withSuccess("""
                        {"id":"5O190127TN364715T","status":"PAYER_ACTION_REQUIRED","links":[
                          {"href":"https://api-m.sandbox.paypal.com/v2/checkout/orders/5O190127TN364715T","rel":"self","method":"GET"},
                          {"href":"https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T","rel":"payer-action","method":"GET"}]}
                        """, MediaType.APPLICATION_JSON));

        PaypalOrder order = client.createOrder(REQUEST);

        assertThat(order).isEqualTo(new PaypalOrder("5O190127TN364715T",
                "https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T"));
        server.verify();
    }

    @Test
    void createOrderFallsBackToTheApproveLink() {
        expectToken();
        server.expect(requestTo(SANDBOX + "/v2/checkout/orders"))
                .andRespond(withSuccess("""
                        {"id":"ABC","status":"CREATED","links":[
                          {"href":"https://www.sandbox.paypal.com/checkoutnow?token=ABC","rel":"approve","method":"GET"}]}
                        """, MediaType.APPLICATION_JSON));

        assertThat(client.createOrder(REQUEST).approvalLink()).isEqualTo("https://www.sandbox.paypal.com/checkoutnow?token=ABC");
    }

    @Test
    void createOrderWithoutApprovalLinkFails() {
        expectToken();
        server.expect(requestTo(SANDBOX + "/v2/checkout/orders"))
                .andRespond(withSuccess("{\"id\":\"ABC\",\"links\":[]}", MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> client.createOrder(REQUEST)).isInstanceOf(PaypalErrorException.class);
    }

    @Test
    void createOrderRejectedByPaypalFails() {
        expectToken();
        server.expect(requestTo(SANDBOX + "/v2/checkout/orders"))
                .andRespond(withStatus(HttpStatus.UNPROCESSABLE_CONTENT));

        assertThatThrownBy(() -> client.createOrder(REQUEST)).isInstanceOf(PaypalErrorException.class);
    }

    @Test
    void captureReportsCompletedCapture() {
        expectToken();
        server.expect(requestTo(SANDBOX + "/v2/checkout/orders/5O190127TN364715T/capture"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer access-token"))
                .andExpect(header("PayPal-Request-Id", "capture-5O190127TN364715T"))
                .andRespond(withSuccess(capture("COMPLETED"), MediaType.APPLICATION_JSON));

        assertThat(client.captureOrder("5O190127TN364715T")).isTrue();
        server.verify();
    }

    @Test
    void captureReportsDeclinedCaptureAsUnpaid() {
        expectToken();
        server.expect(requestTo(SANDBOX + "/v2/checkout/orders/5O190127TN364715T/capture"))
                .andRespond(withSuccess(capture("DECLINED"), MediaType.APPLICATION_JSON));

        assertThat(client.captureOrder("5O190127TN364715T")).isFalse();
    }

    @Test
    void requestsGoToTheConfiguredApiAndPaths() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer live = MockRestServiceServer.bindTo(builder).build();
        PaypalRestClient service = new PaypalRestClient(policy("https://api-m.paypal.com",
                "/v9/token", "/v9/orders", "/v9/orders/{id}/take"), builder);
        live.expect(requestTo("https://api-m.paypal.com/v9/token"))
                .andRespond(withSuccess("{\"access_token\":\"access-token\"}", MediaType.APPLICATION_JSON));
        live.expect(requestTo("https://api-m.paypal.com/v9/orders/ABC/take"))
                .andRespond(withSuccess(capture("COMPLETED"), MediaType.APPLICATION_JSON));

        assertThat(service.captureOrder("ABC")).isTrue();
        live.verify();
    }

    private static PaypalPolicy policy(String apiUrl) {
        return policy(apiUrl, "/v1/oauth2/token", "/v2/checkout/orders", "/v2/checkout/orders/{id}/capture");
    }

    private static PaypalPolicy policy(String apiUrl, String tokenPath, String ordersPath, String capturePath) {
        return new PaypalPolicy() {
            @Override
            public String apiUrl() {
                return apiUrl;
            }

            @Override
            public String clientId() {
                return "client";
            }

            @Override
            public String clientSecret() {
                return "secret";
            }

            @Override
            public String tokenPath() {
                return tokenPath;
            }

            @Override
            public String ordersPath() {
                return ordersPath;
            }

            @Override
            public String capturePath() {
                return capturePath;
            }
        };
    }

    private void expectToken() {
        server.expect(requestTo(SANDBOX + "/v1/oauth2/token"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Basic Y2xpZW50OnNlY3JldA=="))
                .andExpect(content().string("grant_type=client_credentials"))
                .andExpect(headerDoesNotExist("PayPal-Request-Id"))
                .andRespond(withSuccess("{\"access_token\":\"access-token\",\"token_type\":\"Bearer\"}",
                        MediaType.APPLICATION_JSON));
    }

    private static String capture(String status) {
        return """
                {"id":"5O190127TN364715T","status":"COMPLETED","purchase_units":[{"payments":{"captures":[
                  {"id":"3C679366HH908993F","status":"%s","amount":{"currency_code":"PLN","value":"45.50"}}]}}]}
                """.formatted(status);
    }
}
