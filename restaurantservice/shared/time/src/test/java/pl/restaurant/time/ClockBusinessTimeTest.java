package pl.restaurant.time;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class ClockBusinessTimeTest {
    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");

    private static BusinessTime at(String instant) {
        return new ClockBusinessTime(Clock.fixed(Instant.parse(instant), ZoneOffset.UTC), () -> WARSAW);
    }

    @ParameterizedTest(name = "{0} is {1} in Warsaw")
    @CsvSource({
            "2026-12-18T17:30:00Z, 2026-12-18T18:30:00",
            "2026-07-14T17:30:00Z, 2026-07-14T19:30:00",
            "2026-03-29T00:59:59Z, 2026-03-29T01:59:59",
            "2026-03-29T01:00:00Z, 2026-03-29T03:00:00",
            "2026-10-25T00:30:00Z, 2026-10-25T02:30:00",
            "2026-10-25T01:30:00Z, 2026-10-25T02:30:00"
    })
    void showsTheMomentOnTheRestaurantsClock(String instant, String local) {
        assertThat(at(instant).localNow()).isEqualTo(LocalDateTime.parse(local));
    }

    @ParameterizedTest(name = "{0} is on {1} in Warsaw")
    @CsvSource({
            "2026-12-18T22:59:59.999Z, 2026-12-18",
            "2026-12-18T23:00:00Z, 2026-12-19",
            "2026-07-14T21:59:59.999Z, 2026-07-14",
            "2026-07-14T22:00:00Z, 2026-07-15"
    })
    void switchesTheDayAtMidnightInWarsaw(String instant, String day) {
        assertThat(at(instant).today()).isEqualTo(LocalDate.parse(day));
    }

    @ParameterizedTest(name = "{0} starts at {1}")
    @CsvSource({
            "2026-12-19, 2026-12-18T23:00:00Z",
            "2026-07-15, 2026-07-14T22:00:00Z",
            "2026-03-29, 2026-03-28T23:00:00Z",
            "2026-03-30, 2026-03-29T22:00:00Z",
            "2026-10-25, 2026-10-24T22:00:00Z",
            "2026-10-26, 2026-10-25T23:00:00Z"
    })
    void startsADayAtMidnightInWarsaw(String day, String start) {
        assertThat(at("2026-12-18T12:00:00Z").startOf(LocalDate.parse(day))).isEqualTo(Instant.parse(start));
    }

    @Test
    void keepsTwoMomentsApartThatShowTheSameTimeWhenTheClocksGoBack() {
        BusinessTime first = at("2026-10-25T00:30:00Z");
        BusinessTime second = at("2026-10-25T01:30:00Z");

        assertThat(first.localNow()).isEqualTo(second.localNow());
        assertThat(Duration.between(first.now(), second.now())).isEqualTo(Duration.ofHours(1));
    }

    @Test
    void returnsTheMomentOfTheClockAndTheConfiguredZone() {
        BusinessTime time = at("2026-12-18T17:30:00Z");

        assertThat(time.now()).isEqualTo(Instant.parse("2026-12-18T17:30:00Z"));
        assertThat(time.zone()).isEqualTo(WARSAW);
    }
}
