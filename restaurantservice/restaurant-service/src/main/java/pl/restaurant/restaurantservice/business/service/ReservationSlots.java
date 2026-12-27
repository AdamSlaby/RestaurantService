package pl.restaurant.restaurantservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Component;
import pl.restaurant.restaurantservice.data.entity.OpeningHourEntity;
import pl.restaurant.restaurantservice.data.repository.OpeningHourRepo;
import pl.restaurant.time.BusinessTime;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Stream;

@Component
@AllArgsConstructor
public class ReservationSlots {
    private final OpeningHourRepo openingHourRepo;
    private final ReservationPolicy reservationPolicy;
    private final BusinessTime businessTime;

    public List<LocalDateTime> startsOn(LocalDate day, Long restaurantId) {
        LocalDateTime now = businessTime.localNow();
        return openingHourRepo.getHoursByRestaurant(restaurantId).stream()
                .filter(hours -> hours.getWeekDayNr() == day.getDayOfWeek().getValue())
                .flatMap(hours -> startsWithin(hours, day))
                .filter(start -> start.isAfter(now))
                .toList();
    }

    private Stream<LocalDateTime> startsWithin(OpeningHourEntity hours, LocalDate day) {
        if (hours.getFromHour().equals(hours.getToHour())) {
            return Stream.empty();
        }
        Duration length = reservationPolicy.length();
        LocalDateTime opening = day.atTime(hours.getFromHour());
        LocalDateTime closing = closingOf(hours, day);
        return Stream.iterate(opening,
                start -> !start.plus(length).isAfter(closing) && start.toLocalDate().equals(day),
                start -> start.plus(length));
    }

    private static LocalDateTime closingOf(OpeningHourEntity hours, LocalDate day) {
        boolean closesAfterMidnight = hours.getToHour().isBefore(hours.getFromHour());
        return (closesAfterMidnight ? day.plusDays(1) : day).atTime(hours.getToHour());
    }
}
