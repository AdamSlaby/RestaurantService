package pl.restaurant.restaurantservice.business.configuration;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import org.hibernate.validator.constraints.time.DurationMax;
import org.hibernate.validator.constraints.time.DurationMin;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.restaurantservice.business.service.ReservationPolicy;

import java.time.Duration;

@Validated
@ConfigurationProperties(prefix = "app.reservation")
public record ReservationProperties(@NotNull @DurationMin(hours = 1) @DurationMax(hours = 12) Duration length)
        implements ReservationPolicy {
    @AssertTrue(message = "must be whole hours")
    public boolean isLengthInWholeHours() {
        return length == null || length.toMinutesPart() == 0 && length.toSecondsPart() == 0 && length.toNanosPart() == 0;
    }
}
