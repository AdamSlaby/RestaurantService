package pl.restaurant.mailservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.mailservice.business.configuration.MessagingProperties;
import pl.restaurant.mailservice.business.service.MessagingPolicy;

import static org.assertj.core.api.Assertions.assertThat;

class MessagingPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheQueuesAndNamesTheirFailedQueues() {
        runner.withPropertyValues("app.messaging.reservation-queue=reservation", "app.messaging.order-queue=order",
                        "app.messaging.failed-queue-prefix=failed.")
                .run(context -> {
                    MessagingPolicy policy = context.getBean(MessagingPolicy.class);
                    assertThat(policy.queues()).containsExactly("reservation", "order");
                    assertThat(policy.failedQueue("reservation")).isEqualTo("failed.reservation");
                });
    }

    @Test
    void aMissingFailedQueuePrefixStopsTheStart() {
        runner.withPropertyValues("app.messaging.reservation-queue=reservation", "app.messaging.order-queue=order")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("failedQueuePrefix");
                });
    }

    @EnableConfigurationProperties(MessagingProperties.class)
    static class Config {
    }
}
