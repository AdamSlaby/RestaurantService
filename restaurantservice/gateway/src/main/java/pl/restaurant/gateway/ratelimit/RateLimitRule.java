package pl.restaurant.gateway.ratelimit;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.hibernate.validator.constraints.time.DurationMin;
import org.springframework.http.HttpMethod;

import java.time.Duration;

public record RateLimitRule(@NotNull HttpMethod method, @NotBlank String path, @Positive int requests,
		@NotNull @DurationMin(seconds = 1) Duration window) {
}
