package pl.restaurant.mailservice.business.configuration;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.mailservice.business.service.MessagingPolicy;

import java.util.List;

@Validated
@ConfigurationProperties(prefix = "app.messaging")
public record MessagingProperties(@NotBlank String reservationQueue, @NotBlank String orderQueue,
                                  @NotBlank String failedQueuePrefix) implements MessagingPolicy {
    @Override
    public List<String> queues() {
        return List.of(reservationQueue, orderQueue);
    }
}
