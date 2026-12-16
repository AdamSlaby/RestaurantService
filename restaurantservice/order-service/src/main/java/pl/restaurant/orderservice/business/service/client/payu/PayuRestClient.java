package pl.restaurant.orderservice.business.service.client.payu;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import pl.restaurant.orderservice.api.request.payu.PayuAuthResponse;
import pl.restaurant.orderservice.api.request.payu.PayuResponse;
import pl.restaurant.orderservice.api.response.payu.Payload;
import pl.restaurant.orderservice.business.exception.PayuErrorException;

import java.util.function.Supplier;

@Component
public class PayuRestClient implements PayuClient {
    private final PayuPolicy policy;
    private final RestClient restClient;

    public PayuRestClient(PayuPolicy policy, @Qualifier("payuHttpClient") RestClient restClient) {
        this.policy = policy;
        this.restClient = restClient;
    }

    @Override
    public String createOrder(Payload payload) {
        payload.setMerchantPosId(policy.posId());
        String token = accessToken();
        PayuResponse response = call(() -> restClient.post()
                .uri(policy.ordersPath())
                .headers(headers -> headers.setBearerAuth(token))
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .body(PayuResponse.class));
        if (response.getRedirectUri() == null) {
            throw new PayuErrorException("PayU nie zwrócił odnośnika do płatności");
        }
        return response.getRedirectUri();
    }

    private String accessToken() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", policy.clientId());
        form.add("client_secret", policy.clientSecret());
        PayuAuthResponse response = call(() -> restClient.post()
                .uri(policy.tokenPath())
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(PayuAuthResponse.class));
        return response.getAccess_token();
    }

    private static <T> T call(Supplier<T> request) {
        try {
            T response = request.get();
            if (response == null) {
                throw new PayuErrorException("PayU nie zwrócił odpowiedzi");
            }
            return response;
        } catch (RestClientException ex) {
            throw new PayuErrorException(ex.getMessage());
        }
    }
}
