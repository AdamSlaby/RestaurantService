package pl.restaurant.mailservice.business.configuration;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.mailservice.business.service.SenderPolicy;

@Validated
@ConfigurationProperties(prefix = "app.mail")
public record SenderProperties(@NotBlank String from, @NotBlank String restaurantAddress) implements SenderPolicy {
}
