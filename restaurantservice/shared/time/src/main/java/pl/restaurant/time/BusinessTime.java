package pl.restaurant.time;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

public interface BusinessTime {
    Instant now();

    LocalDateTime localNow();

    LocalDate today();

    Instant startOf(LocalDate day);

    ZoneId zone();
}
