package pl.restaurant.restaurantservice.business.templetemethod;

import pl.restaurant.restaurantservice.api.response.AvailableHour;
import pl.restaurant.restaurantservice.data.entity.FoodTableEntity;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class AvailableHoursForLargeGroupTemplate extends AvailableHoursTemplate {
    private static final Comparator<Map.Entry<Integer, List<FoodTableEntity>>> FEWEST_TABLES_THEN_SEATS =
            Comparator.<Map.Entry<Integer, List<FoodTableEntity>>>comparingInt(choice -> choice.getValue().size())
                    .thenComparingInt(Map.Entry::getKey);

    @Override
    void addAvailableHours(Set<FoodTableEntity> availableTables, List<AvailableHour> hours, LocalDateTime start,
                           int peopleNr) {
        List<Long> tableIds = fewestTablesBySeats(availableTables, peopleNr).entrySet().stream()
                .filter(choice -> choice.getKey() >= peopleNr)
                .min(FEWEST_TABLES_THEN_SEATS)
                .orElseThrow().getValue().stream()
                .map(FoodTableEntity::getTableId)
                .toList();
        hours.add(new AvailableHour(start, tableIds));
    }

    private static Map<Integer, List<FoodTableEntity>> fewestTablesBySeats(Set<FoodTableEntity> tables, int peopleNr) {
        Map<Integer, List<FoodTableEntity>> choices = new HashMap<>();
        choices.put(0, List.of());
        for (FoodTableEntity table : tables) {
            Map.copyOf(choices).forEach((seats, chosen) -> {
                if (seats < peopleNr) {
                    choices.merge(seats + table.getSeatsNr(), with(chosen, table),
                            (known, found) -> found.size() < known.size() ? found : known);
                }
            });
        }
        return choices;
    }

    private static List<FoodTableEntity> with(List<FoodTableEntity> chosen, FoodTableEntity table) {
        List<FoodTableEntity> tables = new ArrayList<>(chosen);
        tables.add(table);
        return tables;
    }
}
