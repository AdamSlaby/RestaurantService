package pl.restaurant.gateway.ratelimit;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.util.List;

@Validated
@ConfigurationProperties("app.rate-limit")
public record RateLimitProperties(@NotEmpty List<@Valid RateLimitRule> rules, @PositiveOrZero int trustedProxies,
		@Positive int maxClients) implements RateLimitPolicy {
	public RateLimitProperties {
		rules = rules == null ? List.of() : List.copyOf(rules);
	}
}
