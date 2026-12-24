package pl.restaurant.restaurantservice.business.templetemethod;

import pl.restaurant.restaurantservice.api.response.AvailableHour;
import pl.restaurant.restaurantservice.data.entity.FoodTableEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

public abstract class AvailableHoursTemplate {
    public List<AvailableHour> getAvailableHours(Set<FoodTableEntity> tables, List<LocalDateTime> starts,
                                                 List<ReservationEntity> reservations, int peopleNr, Duration slotLength) {
        if (peopleNr <= 0)
            throw new IllegalArgumentException("People number cannot be 0 or negative number");
        List<AvailableHour> hours = new ArrayList<>();
        for (LocalDateTime start : starts) {
            Set<FoodTableEntity> availableTables = new LinkedHashSet<>(tables);
            removeUnavailableTables(reservations, availableTables, start, start.plus(slotLength));
            int availableSeats = getAvailableSeatsAmount(availableTables);
            if (availableSeats < peopleNr)
                continue;
            addAvailableHours(availableTables, hours, start, peopleNr);
        }
        return hours;
    }

    protected int getAvailableSeatsAmount(Set<FoodTableEntity> availableTables) {
        int availableSeats = 0;
        for (FoodTableEntity table : availableTables)
            availableSeats += table.getSeatsNr();
        return availableSeats;
    }

    protected void removeUnavailableTables(List<ReservationEntity> reservations,
                                         Set<FoodTableEntity> availableTables,
                                         LocalDateTime from, LocalDateTime to) {
        reservations.stream()
                .filter(el -> el.getFromHour().isBefore(to) && el.getToHour().isAfter(from))
                .collect(Collectors.toList())
                .forEach(reservation -> {
                    reservation.getTables().forEach(reservationTable -> {
                        FoodTableEntity table = reservationTable.getRestaurantTable().getTable();
                        availableTables.remove(table);
                    });
                });
    }

    abstract void addAvailableHours(Set<FoodTableEntity> availableTables, List<AvailableHour> hours, LocalDateTime start,
                                    int peopleNr);
}
