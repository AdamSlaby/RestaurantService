package pl.restaurant.orderservice.business.configuration;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.hibernate.validator.constraints.time.DurationMin;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.orderservice.business.service.payment.PaymentTermsPolicy;

import java.time.Duration;

@Validated
@ConfigurationProperties(prefix = "app.payment.terms")
public record PaymentTermsProperties(@NotNull @DurationMin(minutes = 1) Duration paymentDeadline,
                                     @NotNull @Pattern(regexp = "[A-Z]{3}") String currency,
                                     @NotNull @DurationMin(minutes = 1) Duration unpaidCheckInterval,
                                     @NotNull @DurationMin(minutes = 1) Duration unpaidCheckWindow) implements PaymentTermsPolicy {
}
