package pl.restaurant.menuservice.unit;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import pl.restaurant.menuservice.business.service.MenuServiceImpl;
import pl.restaurant.menuservice.data.entity.Season;
import pl.restaurant.time.ClockBusinessTime;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class MenuSeasonTest {

    @ParameterizedTest(name = "at {0} the menu season is {1}")
    @CsvSource({
            "2026-02-28T22:59:59Z, WINTER",
            "2026-02-28T23:30:00Z, SPRING",
            "2026-05-31T21:59:59Z, SPRING",
            "2026-05-31T22:30:00Z, SUMMER",
            "2026-08-31T22:30:00Z, AUTUMN",
            "2026-11-30T23:30:00Z, WINTER",
            "2026-12-31T23:30:00Z, WINTER"
    })
    void picksTheSeasonOfTheRestaurantsDay(String now, Season season) {
        MenuServiceImpl menuService = new MenuServiceImpl(null, null, null, new ClockBusinessTime(
                Clock.fixed(Instant.parse(now), ZoneOffset.UTC), () -> ZoneId.of("Europe/Warsaw")));

        assertThat(menuService.getCurrentSeason()).isEqualTo(season);
    }
}
