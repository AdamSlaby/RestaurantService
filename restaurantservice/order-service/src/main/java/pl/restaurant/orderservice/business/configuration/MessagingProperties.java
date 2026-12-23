package pl.restaurant.orderservice.business.configuration;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.orderservice.business.service.MessagingPolicy;

@Validated
@ConfigurationProperties(prefix = "app.messaging")
public record MessagingProperties(@NotBlank String orderQueue) implements MessagingPolicy {
}
