package pl.restaurant.time;

import java.time.ZoneId;

public interface TimeZonePolicy {
    ZoneId zone();
}
