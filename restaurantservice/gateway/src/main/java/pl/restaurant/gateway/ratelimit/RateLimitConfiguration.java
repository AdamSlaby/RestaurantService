package pl.restaurant.gateway.ratelimit;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.Duration;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(RateLimitProperties.class)
public class RateLimitConfiguration {
	@Bean
	TokenBuckets tokenBuckets(RateLimitPolicy policy) {
		Duration longest = policy.rules().stream().map(RateLimitRule::window).max(Duration::compareTo).orElse(Duration.ofMinutes(1));
		return new TokenBuckets(policy.maxClients(), longest, Clock.systemUTC());
	}

	@Bean
	RateLimitFilter rateLimitFilter(RateLimitPolicy policy, TokenBuckets buckets) {
		return new RateLimitFilter(policy, buckets);
	}
}
