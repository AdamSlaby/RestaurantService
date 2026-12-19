package pl.restaurant.time.autoconfigure;

import jakarta.validation.Validator;
import jakarta.validation.constraints.Future;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import pl.restaurant.time.BusinessTime;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class TimeAutoConfigurationTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class, TimeAutoConfiguration.class));

    @Test
    void createsAUtcClockInWholeMillisecondsAndTheBusinessTimeOfTheConfiguredZone() {
        runner.withPropertyValues("app.time.zone=Europe/Warsaw").run(context -> {
            Clock clock = context.getBean(Clock.class);
            assertThat(clock.getZone()).isEqualTo(ZoneOffset.UTC);
            assertThat(clock.instant().getNano() % 1_000_000).isZero();
            assertThat(context.getBean(BusinessTime.class).zone()).isEqualTo(ZoneId.of("Europe/Warsaw"));
        });
    }

    @Test
    void missingZoneStopsTheStart() {
        runner.run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("zone");
        });
    }

    @Test
    void unknownZoneStopsTheStart() {
        runner.withPropertyValues("app.time.zone=Mars/Olympus").run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("Mars/Olympus");
        });
    }

    @Test
    void stepsAsideForAClockOfTheService() {
        runner.withPropertyValues("app.time.zone=Europe/Warsaw").withUserConfiguration(FixedClock.class).run(context -> {
            assertThat(context.getBean(Clock.class)).isSameAs(FixedClock.CLOCK);
            assertThat(context.getBean(BusinessTime.class).now()).isEqualTo(Instant.parse("2026-12-18T17:30:00Z"));
        });
    }

    @Test
    void validatesFutureDatesAgainstTheRestaurantsClock() {
        runner.withPropertyValues("app.time.zone=Europe/Warsaw").withUserConfiguration(FixedClock.class).run(context -> {
            Validator validator = context.getBean(Validator.class);
            assertThat(validator.validate(new Booking(LocalDateTime.parse("2026-12-18T19:00:00")))).isEmpty();
            assertThat(validator.validate(new Booking(LocalDateTime.parse("2026-12-18T18:00:00")))).hasSize(1);
        });
    }

    record Booking(@Future LocalDateTime slot) {
    }

    @Configuration(proxyBeanMethods = false)
    static class FixedClock {
        static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-18T17:30:00Z"), ZoneOffset.UTC);

        @Bean
        Clock clock() {
            return CLOCK;
        }
    }
}
