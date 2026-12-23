package pl.restaurant.orderservice.business.service.client.paypal;

import tools.jackson.databind.JsonNode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;

import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Supplier;

@Component
public class PaypalRestClient implements PaypalClient {
    private final PaypalPolicy policy;
    private final RestClient restClient;

    public PaypalRestClient(PaypalPolicy policy, RestClient.Builder restClientBuilder) {
        this.policy = policy;
        this.restClient = restClientBuilder.baseUrl(policy.apiUrl()).build();
    }

    @Override
    public PaypalOrder createOrder(PaypalOrderRequest request) {
        Map<String, Object> body = Map.of(
                "intent", "CAPTURE",
                "purchase_units", List.of(Map.of(
                        "custom_id", request.customId(),
                        "description", request.description(),
                        "amount", Map.of(
                                "currency_code", request.currency(),
                                "value", request.amount().setScale(2, RoundingMode.UNNECESSARY).toPlainString()))),
                "payment_source", Map.of("paypal", Map.of("experience_context", Map.of(
                        "return_url", request.returnUrl(),
                        "cancel_url", request.cancelUrl(),
                        "user_action", "PAY_NOW"))));
        String token = accessToken();
        JsonNode response = call(() -> restClient.post()
                .uri(policy.ordersPath())
                .headers(headers -> {
                    headers.setBearerAuth(token);
                    headers.set("PayPal-Request-Id", UUID.randomUUID().toString());
                })
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(JsonNode.class));
        String id = response.path("id").asString(null);
        String approvalLink = link(response, "payer-action");
        if (approvalLink == null) {
            approvalLink = link(response, "approve");
        }
        if (id == null || approvalLink == null) {
            throw new PaypalErrorException("PayPal nie zwrócił odnośnika do płatności");
        }
        return new PaypalOrder(id, approvalLink);
    }

    @Override
    public boolean captureOrder(String paypalOrderId) {
        String token = accessToken();
        JsonNode response = call(() -> restClient.post()
                .uri(policy.capturePath(), paypalOrderId)
                .headers(headers -> {
                    headers.setBearerAuth(token);
                    headers.set("PayPal-Request-Id", "capture-" + paypalOrderId);
                })
                .contentType(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(JsonNode.class));
        String status = response.path("purchase_units").path(0).path("payments").path("captures").path(0)
                .path("status").asString("");
        return status.equals("COMPLETED");
    }

    private String accessToken() {
        JsonNode response = call(() -> restClient.post()
                .uri(policy.tokenPath())
                .headers(headers -> headers.setBasicAuth(policy.clientId(), policy.clientSecret()))
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body("grant_type=client_credentials")
                .retrieve()
                .body(JsonNode.class));
        return response.path("access_token").asString();
    }

    private static String link(JsonNode response, String rel) {
        for (JsonNode link : response.path("links")) {
            if (rel.equals(link.path("rel").asString())) {
                return link.path("href").asString(null);
            }
        }
        return null;
    }

    private static JsonNode call(Supplier<JsonNode> request) {
        try {
            JsonNode response = request.get();
            if (response == null) {
                throw new PaypalErrorException("PayPal nie zwrócił odpowiedzi");
            }
            return response;
        } catch (RestClientException ex) {
            throw new PaypalErrorException(ex.getMessage());
        }
    }
}
