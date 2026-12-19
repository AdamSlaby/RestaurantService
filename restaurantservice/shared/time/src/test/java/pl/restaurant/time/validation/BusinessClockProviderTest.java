package pl.restaurant.time.validation;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Past;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class BusinessClockProviderTest {

    record Booking(@Future LocalDateTime slot) {
    }

    record Visit(@Past LocalDateTime slot) {
    }

    private static Validator validatorAt(String instant) {
        Clock clock = Clock.fixed(Instant.parse(instant), ZoneOffset.UTC);
        return Validation.byDefaultProvider().configure()
                .clockProvider(new BusinessClockProvider(clock, () -> ZoneId.of("Europe/Warsaw")))
                .buildValidatorFactory().getValidator();
    }

    @ParameterizedTest(name = "at {0} a slot at {1} is in the future: {2}")
    @CsvSource({
            "2026-12-18T17:30:00Z, 2026-12-18T19:00:00, true",
            "2026-12-18T18:30:00Z, 2026-12-18T19:00:00, false",
            "2026-07-14T16:30:00Z, 2026-07-14T19:00:00, true",
            "2026-07-14T17:30:00Z, 2026-07-14T19:00:00, false"
    })
    void comparesFutureSlotsWithTheRestaurantsClock(String now, String slot, boolean future) {
        assertThat(validatorAt(now).validate(new Booking(LocalDateTime.parse(slot))).isEmpty()).isEqualTo(future);
    }

    @ParameterizedTest(name = "at {0} a slot at {1} is in the past: {2}")
    @CsvSource({
            "2026-12-18T17:30:00Z, 2026-12-18T19:00:00, false",
            "2026-12-18T18:30:00Z, 2026-12-18T19:00:00, true"
    })
    void comparesPastSlotsWithTheRestaurantsClock(String now, String slot, boolean past) {
        assertThat(validatorAt(now).validate(new Visit(LocalDateTime.parse(slot))).isEmpty()).isEqualTo(past);
    }
}
