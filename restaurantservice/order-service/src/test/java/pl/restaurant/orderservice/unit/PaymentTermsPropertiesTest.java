package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.orderservice.business.configuration.PaymentTermsProperties;
import pl.restaurant.orderservice.business.service.payment.PaymentTermsPolicy;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class PaymentTermsPropertiesTest {
    private static final String[] VALID = {"app.payment.terms.payment-deadline=30m", "app.payment.terms.currency=PLN",
            "app.payment.terms.unpaid-check-interval=30m", "app.payment.terms.unpaid-check-window=1h"};

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsThePaymentTerms() {
        runner.withPropertyValues(VALID).run(context -> {
            PaymentTermsPolicy policy = context.getBean(PaymentTermsPolicy.class);
            assertThat(policy.paymentDeadline()).isEqualTo(Duration.ofMinutes(30));
            assertThat(policy.currency()).isEqualTo("PLN");
            assertThat(policy.unpaidCheckWindow()).isEqualTo(Duration.ofHours(1));
        });
    }

    @Test
    void aCurrencyThatIsNotAThreeLetterCodeStopsTheStart() {
        runner.withPropertyValues(VALID).withPropertyValues("app.payment.terms.currency=zł")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("currency"));
    }

    @Test
    void aDeadlineUnderAMinuteStopsTheStart() {
        runner.withPropertyValues(VALID).withPropertyValues("app.payment.terms.payment-deadline=30s")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("paymentDeadline"));
    }

    @Test
    void withoutTheCheckWindowTheServiceDoesNotStart() {
        runner.withPropertyValues("app.payment.terms.payment-deadline=30m", "app.payment.terms.currency=PLN",
                        "app.payment.terms.unpaid-check-interval=30m")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("unpaidCheckWindow"));
    }

    @EnableConfigurationProperties(PaymentTermsProperties.class)
    static class Config {
    }
}
