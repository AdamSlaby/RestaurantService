package pl.restaurant.time;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

public class ClockBusinessTime implements BusinessTime {
    private final Clock clock;
    private final TimeZonePolicy policy;

    public ClockBusinessTime(Clock clock, TimeZonePolicy policy) {
        this.clock = clock;
        this.policy = policy;
    }

    @Override
    public Instant now() {
        return clock.instant();
    }

    @Override
    public LocalDateTime localNow() {
        return LocalDateTime.ofInstant(clock.instant(), policy.zone());
    }

    @Override
    public LocalDate today() {
        return LocalDate.ofInstant(clock.instant(), policy.zone());
    }

    @Override
    public Instant startOf(LocalDate day) {
        return day.atStartOfDay(policy.zone()).toInstant();
    }

    @Override
    public ZoneId zone() {
        return policy.zone();
    }
}
