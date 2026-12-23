package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.restaurantservice.business.configuration.ReservationProperties;
import pl.restaurant.restaurantservice.business.service.ReservationPolicy;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class ReservationPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheReservationLength() {
        runner.withPropertyValues("app.reservation.length=3h")
                .run(context -> assertThat(context.getBean(ReservationPolicy.class).length()).isEqualTo(Duration.ofHours(3)));
    }

    @Test
    void aLengthThatIsNotWholeHoursStopsTheStart() {
        runner.withPropertyValues("app.reservation.length=90m")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("lengthInWholeHours"));
    }

    @Test
    void aLengthUnderAnHourStopsTheStart() {
        runner.withPropertyValues("app.reservation.length=30m")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("length"));
    }

    @Test
    void withoutALengthTheServiceDoesNotStart() {
        runner.run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("length"));
    }

    @EnableConfigurationProperties(ReservationProperties.class)
    static class Config {
    }
}
