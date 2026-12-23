package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.restaurantservice.business.configuration.MessagingProperties;
import pl.restaurant.restaurantservice.business.service.MessagingPolicy;

import static org.assertj.core.api.Assertions.assertThat;

class MessagingPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheQueueName() {
        runner.withPropertyValues("app.messaging.reservation-queue=bookings")
                .run(context -> assertThat(context.getBean(MessagingPolicy.class).reservationQueue()).isEqualTo("bookings"));
    }

    @Test
    void withoutTheQueueNameTheServiceDoesNotStart() {
        runner.run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("reservationQueue"));
    }

    @EnableConfigurationProperties(MessagingProperties.class)
    static class Config {
    }
}
