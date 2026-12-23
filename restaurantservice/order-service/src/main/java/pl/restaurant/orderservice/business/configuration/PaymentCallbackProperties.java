package pl.restaurant.orderservice.business.configuration;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.util.UriComponentsBuilder;
import pl.restaurant.orderservice.business.service.payment.PaymentCallbackPolicy;

import java.util.Map;

@Validated
@ConfigurationProperties(prefix = "app.payment.callback")
public record PaymentCallbackProperties(@NotBlank String paypalSuccessPath, @NotBlank String paypalCancelPath,
                                        @NotBlank String payuNotifyPath)
        implements PaymentCallbackPolicy {

    @Override
    public String paypalSuccessUrl(String serviceUrl, Long orderId, String key) {
        return expand(serviceUrl, paypalSuccessPath, Map.of("orderId", orderId, "key", key));
    }

    @Override
    public String paypalCancelUrl(String serviceUrl, Long orderId, String key) {
        return expand(serviceUrl, paypalCancelPath, Map.of("orderId", orderId, "key", key));
    }

    @Override
    public String payuNotifyUrl(String serviceUrl, Long orderId) {
        return expand(serviceUrl, payuNotifyPath, Map.of("orderId", orderId));
    }

    private static String expand(String serviceUrl, String path, Map<String, Object> variables) {
        return UriComponentsBuilder.fromUriString(serviceUrl + path)
                .buildAndExpand(variables)
                .toUriString();
    }
}
