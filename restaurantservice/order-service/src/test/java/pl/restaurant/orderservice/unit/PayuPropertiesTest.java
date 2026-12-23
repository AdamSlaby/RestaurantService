package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import pl.restaurant.orderservice.business.configuration.PayuProperties;
import pl.restaurant.orderservice.business.service.client.payu.PayuPolicy;

import static org.assertj.core.api.Assertions.assertThat;

class PayuPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class)
            .withPropertyValues("payu.api-url=https://secure.payu.com", "payu.paths.token=/token",
                    "payu.paths.orders=/orders", "payu.pos-id=pos", "payu.client-id=client",
                    "payu.client-secret=secret");

    @Test
    void bindsTheConfiguredValues() {
        runner.withPropertyValues("payu.second-key=second")
                .run(context -> {
                    PayuPolicy policy = context.getBean(PayuPolicy.class);
                    assertThat(policy.apiUrl()).isEqualTo("https://secure.payu.com");
                    assertThat(policy.tokenPath()).isEqualTo("/token");
                    assertThat(policy.ordersPath()).isEqualTo("/orders");
                    assertThat(policy.posId()).isEqualTo("pos");
                    assertThat(policy.clientId()).isEqualTo("client");
                    assertThat(policy.clientSecret()).isEqualTo("secret");
                    assertThat(policy.secondKey()).isEqualTo("second");
                });
    }

    @Test
    void missingSecondKeyStopsTheStart() {
        runner.run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("secondKey");
        });
    }

    @EnableConfigurationProperties(PayuProperties.class)
    static class Config {
    }
}
