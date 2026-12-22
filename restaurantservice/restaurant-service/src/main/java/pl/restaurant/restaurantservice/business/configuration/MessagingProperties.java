package pl.restaurant.restaurantservice.business.configuration;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.restaurantservice.business.service.MessagingPolicy;

@Validated
@ConfigurationProperties(prefix = "app.messaging")
public record MessagingProperties(@NotBlank String reservationQueue) implements MessagingPolicy {
}
