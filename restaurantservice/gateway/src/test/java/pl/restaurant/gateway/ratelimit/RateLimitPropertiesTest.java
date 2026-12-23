package pl.restaurant.gateway.ratelimit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import org.springframework.http.HttpMethod;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimitPropertiesTest {
	private static final String[] VALID = {"app.rate-limit.trusted-proxies=0", "app.rate-limit.max-clients=1000",
			"app.rate-limit.rules[0].method=POST",
			"app.rate-limit.rules[0].path=/mail/", "app.rate-limit.rules[0].requests=3", "app.rate-limit.rules[0].window=10m"};

	private final ApplicationContextRunner runner = new ApplicationContextRunner()
			.withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
			.withUserConfiguration(Config.class);

	@Test
	void bindsTheRules() {
		runner.withPropertyValues(VALID).run(context -> {
			RateLimitPolicy policy = context.getBean(RateLimitPolicy.class);
			assertThat(policy.rules()).containsExactly(new RateLimitRule(HttpMethod.POST, "/mail/", 3, Duration.ofMinutes(10)));
			assertThat(policy.maxClients()).isEqualTo(1000);
		});
	}

	@Test
	void withoutRulesTheGatewayDoesNotStart() {
		runner.withPropertyValues("app.rate-limit.max-clients=1000")
				.run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("rules"));
	}

	@Test
	void aWindowShorterThanASecondStopsTheStart() {
		runner.withPropertyValues(VALID).withPropertyValues("app.rate-limit.rules[0].window=0s")
				.run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("window"));
	}

	@EnableConfigurationProperties(RateLimitProperties.class)
	static class Config {
	}
}
