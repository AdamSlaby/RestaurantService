package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import pl.restaurant.restaurantservice.api.response.AvailableHour;
import pl.restaurant.restaurantservice.business.templetemethod.AvailableHoursForLargeGroupTemplate;
import pl.restaurant.restaurantservice.data.entity.FoodTableEntity;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;

class LargeGroupTablesTest {
    private static final LocalDateTime START = LocalDateTime.of(2026, 12, 28, 18, 0);

    @ParameterizedTest(name = "{1} guests at tables for {0} sit at tables for {2}")
    @CsvSource({
            "2 4 6 8,   7,  8",
            "2 4 6 9,   11, 2 9",
            "2 4 6 8,   13, 6 8",
            "3 3 5 8,   10, 3 8",
            "2 2 4 5,   13, 2 2 4 5",
            "4 4 4 10,  12, 4 10"
    })
    void aLargeGroupGetsTheFewestTablesAndOfThoseTheFewestSpareSeats(String seats, int guests, String expected) {
        Set<FoodTableEntity> tables = tables(seats.trim().split(" "));

        List<Long> chosen = offered(tables, guests).getFirst().getTables();

        assertThat(tables.stream().filter(table -> chosen.contains(table.getTableId())).map(FoodTableEntity::getSeatsNr)
                .map(String::valueOf).collect(Collectors.joining(" "))).isEqualTo(expected);
    }

    @Test
    void aLargeGroupAmongManySmallTablesIsSeatedAtOnce() {
        Set<FoodTableEntity> tables = tables(IntStream.range(0, 60).mapToObj(table -> "2").toArray(String[]::new));

        List<AvailableHour> hours = assertTimeoutPreemptively(Duration.ofSeconds(5), () -> offered(tables, 100));

        assertThat(hours.getFirst().getTables()).hasSize(50).doesNotHaveDuplicates();
    }

    private static List<AvailableHour> offered(Set<FoodTableEntity> tables, int guests) {
        return new AvailableHoursForLargeGroupTemplate().getAvailableHours(tables, List.of(START), List.of(), guests,
                Duration.ofHours(2));
    }

    private static Set<FoodTableEntity> tables(String... seats) {
        return IntStream.range(0, seats.length)
                .mapToObj(i -> new FoodTableEntity(i + 1L, Integer.parseInt(seats[i])))
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }
}
