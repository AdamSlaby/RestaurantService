package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import pl.restaurant.restaurantservice.business.service.ReservationSlots;
import pl.restaurant.restaurantservice.data.entity.OpeningHourEntity;
import pl.restaurant.restaurantservice.data.repository.OpeningHourRepo;
import pl.restaurant.time.BusinessTime;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ReservationSlotsTest {
    private static final LocalDate FRIDAY = LocalDate.of(2026, 12, 18);

    private final OpeningHourRepo openingHourRepo = mock(OpeningHourRepo.class);
    private final BusinessTime businessTime = mock(BusinessTime.class);

    @BeforeEach
    void theDayBefore() {
        when(businessTime.localNow()).thenReturn(FRIDAY.minusDays(1).atTime(12, 0));
    }

    @ParameterizedTest(name = "open {0}-{1}, {2} h each: {3}")
    @CsvSource({
            "12:00, 22:00, 2, 12:00 14:00 16:00 18:00 20:00",
            "12:00, 21:00, 2, 12:00 14:00 16:00 18:00",
            "10:30, 16:00, 2, 10:30 12:30",
            "10:00, 20:00, 3, 10:00 13:00 16:00",
            "18:00, 02:00, 2, 18:00 20:00 22:00",
            "18:00, 00:00, 2, 18:00 20:00 22:00",
            "12:00, 13:00, 2, ''",
            "00:00, 00:00, 2, ''"
    })
    void theSlotsFillTheOpeningHoursOneReservationAfterAnother(LocalTime from, LocalTime to, int hours, String expected) {
        open(5, from, to);

        assertThat(times(slots(hours).startsOn(FRIDAY, 1L))).isEqualTo(expected);
    }

    @Test
    void onlyTheOpeningHoursOfThatWeekdayCount() {
        when(openingHourRepo.getHoursByRestaurant(1L)).thenReturn(List.of(
                hours(4, LocalTime.of(8, 0), LocalTime.of(12, 0)), hours(5, LocalTime.of(12, 0), LocalTime.of(16, 0))));

        assertThat(times(slots(2).startsOn(FRIDAY, 1L))).isEqualTo("12:00 14:00");
    }

    @Test
    void aSlotThatHasStartedIsNoLongerOffered() {
        open(5, LocalTime.of(12, 0), LocalTime.of(20, 0));
        when(businessTime.localNow()).thenReturn(FRIDAY.atTime(14, 0));

        assertThat(times(slots(2).startsOn(FRIDAY, 1L))).isEqualTo("16:00 18:00");
    }

    private ReservationSlots slots(int hours) {
        return new ReservationSlots(openingHourRepo, () -> Duration.ofHours(hours), businessTime);
    }

    private void open(int weekDayNr, LocalTime from, LocalTime to) {
        when(openingHourRepo.getHoursByRestaurant(1L)).thenReturn(List.of(hours(weekDayNr, from, to)));
    }

    private static OpeningHourEntity hours(int weekDayNr, LocalTime from, LocalTime to) {
        return OpeningHourEntity.builder().weekDayNr(weekDayNr).fromHour(from).toHour(to).build();
    }

    private static String times(List<LocalDateTime> starts) {
        return String.join(" ", starts.stream().map(start -> start.toLocalTime().toString()).toList());
    }
}
