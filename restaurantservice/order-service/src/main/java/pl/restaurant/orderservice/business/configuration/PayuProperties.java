package pl.restaurant.orderservice.business.configuration;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.orderservice.business.service.client.payu.PayuPolicy;

@Validated
@ConfigurationProperties(prefix = "payu")
public record PayuProperties(@NotBlank String apiUrl, @Valid @NotNull Paths paths, @NotBlank String posId,
                             @NotBlank String clientId, @NotBlank String clientSecret, @NotBlank String secondKey)
        implements PayuPolicy {

    public record Paths(@NotBlank String token, @NotBlank String orders) {
    }

    @Override
    public String tokenPath() {
        return paths.token();
    }

    @Override
    public String ordersPath() {
        return paths.orders();
    }
}
