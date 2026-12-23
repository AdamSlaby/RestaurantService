package pl.restaurant.time.autoconfigure;

import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.time.TimeZonePolicy;

import java.time.ZoneId;

@Validated
@ConfigurationProperties(prefix = "app.time")
public record TimeProperties(@NotNull ZoneId zone) implements TimeZonePolicy {
}
