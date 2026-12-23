package pl.restaurant.orderservice.business.configuration;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalPolicy;

@Validated
@ConfigurationProperties(prefix = "paypal")
public record PaypalProperties(@NotBlank String apiUrl, @Valid @NotNull Client client, @Valid @NotNull Paths paths)
        implements PaypalPolicy {

    public record Client(@NotBlank String app, @NotBlank String secret) {
    }

    public record Paths(@NotBlank String token, @NotBlank String orders, @NotBlank String capture) {
    }

    @Override
    public String clientId() {
        return client.app();
    }

    @Override
    public String clientSecret() {
        return client.secret();
    }

    @Override
    public String tokenPath() {
        return paths.token();
    }

    @Override
    public String ordersPath() {
        return paths.orders();
    }

    @Override
    public String capturePath() {
        return paths.capture();
    }
}
