package pl.restaurant.restaurantservice.integration;

import org.instancio.Instancio;
import org.instancio.settings.Keys;
import org.junit.jupiter.api.Test;
import pl.restaurant.restaurantservice.api.response.AvailableHour;
import pl.restaurant.restaurantservice.business.templetemethod.AvailableHoursForSmallGroupTemplate;
import pl.restaurant.restaurantservice.business.templetemethod.AvailableHoursTemplate;
import pl.restaurant.restaurantservice.data.entity.FoodTableEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.assertj.core.api.Assertions.assertThat;

public class AvailableHoursTemplateTest {
    private long seed;

    @Test
    public void getAvailableHoursForSmallGroupSuccess() {
        //given
        AvailableHoursTemplate template = new AvailableHoursForSmallGroupTemplate();
        Set<FoodTableEntity> tables = new LinkedHashSet<>(getTables());
        List<LocalDateTime> starts = startsEvery(2);
        List<ReservationEntity> reservations = getReservations();
        //when
        List<AvailableHour> availableHours = template.getAvailableHours(tables, starts, reservations, 4, Duration.ofHours(2));
        //then
        assertThat(availableHours).hasSize(5);
        assertThat(availableHours.get(0).getHour().getHour()).isEqualTo(10);
        assertThat(availableHours.get(1).getHour().getHour()).isEqualTo(12);
        assertThat(availableHours.get(2).getHour().getHour()).isEqualTo(14);
        assertThat(availableHours.get(3).getHour().getHour()).isEqualTo(16);
        assertThat(availableHours.get(4).getHour().getHour()).isEqualTo(20);
        assertThat(availableHours.get(0).getTables().get(0)).isEqualTo(3);
    }

    @Test
    public void aReservationTakesItsTablesFromEverySlotItOverlaps() {
        AvailableHoursTemplate template = new AvailableHoursForSmallGroupTemplate();
        Set<FoodTableEntity> tables = Set.of(FoodTableEntity.builder().tableId(3L).seatsNr(4).build());

        List<AvailableHour> availableHours = template.getAvailableHours(tables, startsEvery(3), getReservations(), 4,
                Duration.ofHours(3));

        assertThat(availableHours).extracting(hour -> hour.getHour().getHour()).containsExactly(10, 13);
    }

    @Test
    public void getAvailableHoursForZeroClients() {
        //given
        AvailableHoursTemplate template = new AvailableHoursForSmallGroupTemplate();
        Set<FoodTableEntity> tables = new LinkedHashSet<>(getTables());
        List<LocalDateTime> starts = startsEvery(2);
        List<ReservationEntity> reservations = getReservations();
        //when
        //then
        assertThrows(IllegalArgumentException.class,
                () -> template.getAvailableHours(tables, starts, reservations, 0, Duration.ofHours(2)));
    }

    @Test
    public void getAvailableHoursForLargeGroupSuccess() {
        //given
        AvailableHoursTemplate template = new AvailableHoursForSmallGroupTemplate();
        Set<FoodTableEntity> tables = new LinkedHashSet<>(getTables());
        List<LocalDateTime> starts = startsEvery(2);
        List<ReservationEntity> reservations = getReservations();
        //when
        List<AvailableHour> availableHours = template.getAvailableHours(tables, starts, reservations, 14, Duration.ofHours(2));
        //then
        assertThat(availableHours).hasSize(5);
        assertThat(availableHours.get(0).getHour().getHour()).isEqualTo(10);
        assertThat(availableHours.get(1).getHour().getHour()).isEqualTo(12);
        assertThat(availableHours.get(2).getHour().getHour()).isEqualTo(14);
        assertThat(availableHours.get(3).getHour().getHour()).isEqualTo(16);
        assertThat(availableHours.get(4).getHour().getHour()).isEqualTo(20);
        assertThat(availableHours.get(0).getTables()).hasSize(4);
    }

    @Test
    public void getAvailableHoursForTooLargeGroup() {
        //given
        AvailableHoursTemplate template = new AvailableHoursForSmallGroupTemplate();
        Set<FoodTableEntity> tables = new LinkedHashSet<>(getTables());
        List<LocalDateTime> starts = startsEvery(2);
        List<ReservationEntity> reservations = getReservations();
        //when
        List<AvailableHour> availableHours = template.getAvailableHours(tables, starts, reservations, 15, Duration.ofHours(2));
        //then
        assertThat(availableHours).hasSize(0);
    }

    private List<LocalDateTime> startsEvery(int hours) {
        return IntStream.iterate(10, hour -> hour <= 20, hour -> hour + hours)
                .mapToObj(hour -> LocalDate.now().atTime(hour, 0))
                .toList();
    }

    private List<FoodTableEntity> getTables() {
        List<FoodTableEntity> tables = new ArrayList<>();
        tables.add(FoodTableEntity.builder().tableId(1L).seatsNr(2).build());
        tables.add(FoodTableEntity.builder().tableId(2L).seatsNr(3).build());
        tables.add(FoodTableEntity.builder().tableId(3L).seatsNr(4).build());
        tables.add(FoodTableEntity.builder().tableId(4L).seatsNr(5).build());
        return tables;
    }

    private List<ReservationEntity> getReservations() {
        List<ReservationEntity> reservations = new ArrayList<>();
        ReservationEntity reservationEntity = random(ReservationEntity.class);
        reservationEntity.setFromHour(LocalDateTime.now().withHour(18).withMinute(0).withSecond(0).withNano(0));
        reservationEntity.setToHour(LocalDateTime.now().withHour(20).withMinute(0).withSecond(0).withNano(0));
        FoodTableEntity table = new ArrayList<>(reservationEntity.getTables()).get(0).getRestaurantTable().getTable();
        table.setTableId(3L);
        table.setSeatsNr(4);
        FoodTableEntity table2 = new ArrayList<>(reservationEntity.getTables()).get(1).getRestaurantTable().getTable();
        table2.setTableId(4L);
        table2.setSeatsNr(5);
        FoodTableEntity table3 = new ArrayList<>(reservationEntity.getTables()).get(2).getRestaurantTable().getTable();
        table3.setTableId(2L);
        table3.setSeatsNr(3);
        reservations.add(reservationEntity);
        return reservations;
    }

    private <T> T random(Class<T> type) {
        return Instancio.of(type)
                .withSetting(Keys.STRING_MIN_LENGTH, 3).withSetting(Keys.STRING_MAX_LENGTH, 3)
                .withSetting(Keys.COLLECTION_MIN_SIZE, 4).withSetting(Keys.COLLECTION_MAX_SIZE, 4)
                .withSeed(seed++)
                .create();
    }
}
