package pl.restaurant.orderservice.unit;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.business.service.statistic.Time;
import pl.restaurant.orderservice.business.service.strategy.DayTimePeriodStrategy;
import pl.restaurant.orderservice.business.service.strategy.MonthTimePeriodStrategy;
import pl.restaurant.orderservice.business.service.strategy.TimePeriodStrategy;
import pl.restaurant.orderservice.business.service.strategy.YearTimePeriodStrategy;
import pl.restaurant.time.BusinessTime;
import pl.restaurant.time.ClockBusinessTime;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TimePeriodStrategyTest {
    private static final BusinessTime TIME = new ClockBusinessTime(
            Clock.fixed(Instant.parse("2026-12-18T12:00:00Z"), ZoneOffset.UTC), () -> ZoneId.of("Europe/Warsaw"));

    @ParameterizedTest(name = "day {0} runs from {1} to {2}")
    @CsvSource(delimiter = ';', value = {
            "Fri, 18 Dec 2026 00:00:00 GMT; 2026-12-17T23:00:00Z; 2026-12-18T22:59:59Z",
            "Tue, 14 Jul 2026 00:00:00 GMT; 2026-07-13T22:00:00Z; 2026-07-14T21:59:59Z",
            "Sun, 29 Mar 2026 00:00:00 GMT; 2026-03-28T23:00:00Z; 2026-03-29T21:59:59Z",
            "Sun, 25 Oct 2026 00:00:00 GMT; 2026-10-24T22:00:00Z; 2026-10-25T22:59:59Z"
    })
    void aDayRunsFromMidnightToTheLastSecondInWarsaw(String period, String from, String to) {
        assertPeriod(new DayTimePeriodStrategy(TIME), period, from, to);
    }

    @ParameterizedTest(name = "month {0} runs from {1} to {2}")
    @CsvSource({
            "2026-03, 2026-02-28T23:00:00Z, 2026-03-31T21:59:59Z",
            "2026-10, 2026-09-30T22:00:00Z, 2026-10-31T22:59:59Z",
            "2026-12, 2026-11-30T23:00:00Z, 2026-12-31T22:59:59Z",
            "2025-12, 2025-11-30T23:00:00Z, 2025-12-31T22:59:59Z"
    })
    void aMonthRunsFromMidnightToTheLastSecondInWarsaw(String period, String from, String to) {
        assertPeriod(new MonthTimePeriodStrategy(TIME), period, from, to);
    }

    @ParameterizedTest(name = "year {0} runs from {1} to {2}")
    @CsvSource({
            "2026, 2025-12-31T23:00:00Z, 2026-12-31T22:59:59Z",
            "2024, 2023-12-31T23:00:00Z, 2024-12-31T22:59:59Z"
    })
    void aYearRunsFromMidnightToTheLastSecondInWarsaw(String period, String from, String to) {
        assertPeriod(new YearTimePeriodStrategy(TIME), period, from, to);
    }

    private static void assertPeriod(TimePeriodStrategy strategy, String period, String from, String to) {
        GenerateChartOptions options = new GenerateChartOptions();
        options.setPeriod(period);

        Time time = strategy.calculateTimePeriod(options);

        assertThat(time.getFrom()).isEqualTo(Instant.parse(from));
        assertThat(time.getTo()).isEqualTo(Instant.parse(to));
    }

    @ParameterizedTest
    @ValueSource(strings = {"12", "2026-13", "grudzień"})
    void aMonthWithoutAReadableYearAndNumberIsRefused(String period) {
        GenerateChartOptions options = new GenerateChartOptions();
        options.setPeriod(period);

        assertThatThrownBy(() -> new MonthTimePeriodStrategy(TIME).calculateTimePeriod(options))
                .isInstanceOf(DateTimeParseException.class);
    }
}
