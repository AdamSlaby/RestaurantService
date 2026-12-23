package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import pl.restaurant.orderservice.business.configuration.PaymentCallbackProperties;
import pl.restaurant.orderservice.business.service.payment.PaymentCallbackPolicy;

import static org.assertj.core.api.Assertions.assertThat;

class PaymentCallbackPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void buildsTheCallbackUrlsFromServiceUrlAndOrderId() {
        runner.withPropertyValues("app.payment.callback.paypal-success-path=/pay/success?id={orderId}&key={key}",
                        "app.payment.callback.paypal-cancel-path=/pay/cancel?id={orderId}&key={key}",
                        "app.payment.callback.payu-notify-path=/pay/payu/notify?id={orderId}")
                .run(context -> {
                    PaymentCallbackPolicy callbacks = context.getBean(PaymentCallbackPolicy.class);
                    assertThat(callbacks.paypalSuccessUrl("https://shop.example.test/order", 5L, "k-1"))
                            .isEqualTo("https://shop.example.test/order/pay/success?id=5&key=k-1");
                    assertThat(callbacks.paypalCancelUrl("https://shop.example.test/order", 5L, "k-1"))
                            .isEqualTo("https://shop.example.test/order/pay/cancel?id=5&key=k-1");
                    assertThat(callbacks.payuNotifyUrl("https://shop.example.test/order", 5L))
                            .isEqualTo("https://shop.example.test/order/pay/payu/notify?id=5");
                });
    }

    @Test
    void missingPathStopsTheStart() {
        runner.withPropertyValues("app.payment.callback.paypal-success-path=/pay/success?id={orderId}")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("paypalCancelPath");
                });
    }

    @EnableConfigurationProperties(PaymentCallbackProperties.class)
    static class Config {
    }
}
