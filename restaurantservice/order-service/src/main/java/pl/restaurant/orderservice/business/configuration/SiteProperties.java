package pl.restaurant.orderservice.business.configuration;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.orderservice.business.service.SitePolicy;

@Validated
@ConfigurationProperties(prefix = "app.site")
public record SiteProperties(@NotBlank String orderServiceUrl, @NotBlank String frontendUrl) implements SitePolicy {
}
