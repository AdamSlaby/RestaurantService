package pl.restaurant.time.validation;

import jakarta.validation.ClockProvider;
import pl.restaurant.time.TimeZonePolicy;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;

public class BusinessClockProvider implements ClockProvider {
    private final Clock clock;
    private final TimeZonePolicy policy;

    public BusinessClockProvider(Clock clock, TimeZonePolicy policy) {
        this.clock = clock;
        this.policy = policy;
    }

    @Override
    public Clock getClock() {
        return new ZonedClock(clock, policy.zone());
    }

    private static final class ZonedClock extends Clock {
        private final Clock delegate;
        private final ZoneId zone;

        private ZonedClock(Clock delegate, ZoneId zone) {
            this.delegate = delegate;
            this.zone = zone;
        }

        @Override
        public ZoneId getZone() {
            return zone;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return new ZonedClock(delegate, zone);
        }

        @Override
        public Instant instant() {
            return delegate.instant();
        }
    }
}
