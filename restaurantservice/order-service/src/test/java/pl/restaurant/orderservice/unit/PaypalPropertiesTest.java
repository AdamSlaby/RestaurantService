package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.validation.ValidationAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import pl.restaurant.orderservice.business.configuration.PaypalProperties;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalPolicy;

import static org.assertj.core.api.Assertions.assertThat;

class PaypalPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheConfiguredValues() {
        runner.withPropertyValues("paypal.api-url=https://api-m.paypal.com",
                        "paypal.client.app=client-id", "paypal.client.secret=client-secret",
                        "paypal.paths.token=/v1/oauth2/token", "paypal.paths.orders=/v2/checkout/orders",
                        "paypal.paths.capture=/v2/checkout/orders/{id}/capture")
                .run(context -> {
                    PaypalPolicy policy = context.getBean(PaypalPolicy.class);
                    assertThat(policy.tokenPath()).isEqualTo("/v1/oauth2/token");
                    assertThat(policy.ordersPath()).isEqualTo("/v2/checkout/orders");
                    assertThat(policy.capturePath()).isEqualTo("/v2/checkout/orders/{id}/capture");
                    assertThat(policy.apiUrl()).isEqualTo("https://api-m.paypal.com");
                    assertThat(policy.clientId()).isEqualTo("client-id");
                    assertThat(policy.clientSecret()).isEqualTo("client-secret");
                });
    }

    @Test
    void missingValueStopsTheStart() {
        runner.withPropertyValues("paypal.client.app=client-id", "paypal.client.secret=client-secret",
                        "paypal.paths.token=/v1/oauth2/token", "paypal.paths.orders=/v2/checkout/orders",
                        "paypal.paths.capture=/v2/checkout/orders/{id}/capture")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("apiUrl");
                });
    }

    @EnableConfigurationProperties(PaypalProperties.class)
    static class Config {
    }
}
