package pl.restaurant.restaurantservice.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.instancio.Select.fields;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.instancio.Instancio;
import org.instancio.settings.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import jakarta.persistence.GeneratedValue;
import jakarta.persistence.OneToMany;
import pl.restaurant.restaurantservice.data.entity.FoodTableEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationTableEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableId;
import pl.restaurant.restaurantservice.data.repository.ReservationRepo;
import pl.restaurant.restaurantservice.data.repository.ReservationTableRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantTableEntityRepo;
import pl.restaurant.restaurantservice.data.repository.TableRepo;
import pl.restaurant.testdatabase.PostgresTest;

@DataJpaTest
@ActiveProfiles("test")
public class ReservationTableRepoTest extends PostgresTest {
    private long seed;
    @Autowired
    ReservationTableRepo repo;

    @Autowired
    ReservationRepo reservationRepo;

    @Autowired
    RestaurantRepo restaurantRepo;

    @Autowired
    TableRepo tableRepo;

    @Autowired
    RestaurantTableEntityRepo restaurantTableEntityRepo;

    private Long reservationId;
    private Long tableId;
    private Long restaurantId;

    @BeforeEach
    public void prepareDatabase() {
        RestaurantEntity restaurant = saveRestaurant();
        this.restaurantId = restaurant.getRestaurantId();
        FoodTableEntity table = saveTable();
        this.tableId = table.getTableId();
        RestaurantTableEntity restaurantTableEntity = saveRestaurantTable(restaurant, table);
        ReservationEntity reservation = saveReservation(16, 18);
        ReservationTableEntity reservationTableEntity = saveReservationTable(restaurantTableEntity, reservation);
        this.reservationId = reservationTableEntity.getReservation().getReservationId();
        ReservationEntity reservation2 = saveReservation(18, 20);
        saveReservationTable(restaurantTableEntity, reservation2);
    }

    @Test
    public void deleteAllReservationsById() {
        //given
        //when
        repo.deleteAllByReservationId(this.reservationId);
        List<ReservationTableEntity> all = repo.findAll();
        //then
        assertThat(all).hasSize(1);
    }

    @Test
    public void theRestaurantOfAReservationIsFoundThroughItsTables() {
        assertThat(repo.getRestaurantId(this.reservationId)).contains(this.restaurantId);
        assertThat(repo.getRestaurantId(-1L)).isEmpty();
    }

    @Test
    public void deleteReservationsByNotExistingId() {
        //given
        //when
        repo.deleteAllByReservationId(-1L);
        List<ReservationTableEntity> all = repo.findAll();
        //then
        assertThat(all).hasSize(2);
    }

    @Test
    public void checkIfReservationExistsAtGivenHourAndWithGivenTableId() {
        //given
        List<Long> tableIds = new ArrayList<>();
        tableIds.add(this.tableId);
        LocalDateTime fromHour = LocalDateTime.now().withHour(16).withMinute(0).withSecond(0).withNano(0);
        //when
        Long reservations = repo.countOverlapping(restaurantId, tableIds, fromHour, fromHour.plusHours(2));
        //then
        assertThat(reservations).isEqualTo(1);
    }

    @Test
    public void checkIfReservationDoesNotExistAtGivenHour() {
        //given
        List<Long> tableIds = new ArrayList<>();
        tableIds.add(this.tableId);
        LocalDateTime fromHour = LocalDateTime.now().withHour(14).withMinute(0).withSecond(0).withNano(0);
        //when
        Long reservations = repo.countOverlapping(restaurantId, tableIds, fromHour, fromHour.plusHours(2));
        //then
        assertThat(reservations).isEqualTo(0);
    }

    @Test
    public void checkIfReservationDoesNotExistWithGivenTableId() {
        //given
        List<Long> tableIds = new ArrayList<>();
        tableIds.add(-1L);
        LocalDateTime fromHour = LocalDateTime.now().withHour(16).withMinute(0).withSecond(0).withNano(0);
        //when
        Long reservations = repo.countOverlapping(restaurantId, tableIds, fromHour, fromHour.plusHours(2));
        //then
        assertThat(reservations).isEqualTo(0);
    }

    @Test
    public void checkIfReservationDoesNotExistAtGivenHourWithGivenTableId() {
        //given
        List<Long> tableIds = new ArrayList<>();
        tableIds.add(-1L);
        LocalDateTime fromHour = LocalDateTime.now().withHour(14).withMinute(0).withSecond(0).withNano(0);
        //when
        Long reservations = repo.countOverlapping(restaurantId, tableIds, fromHour, fromHour.plusHours(2));
        //then
        assertThat(reservations).isEqualTo(0);
    }

    @Test
    public void aReservationIsFoundByAnyTimeThatOverlapsIt() {
        LocalDateTime sixteen = LocalDateTime.now().withHour(16).withMinute(0).withSecond(0).withNano(0);

        assertThat(repo.countOverlapping(restaurantId, List.of(tableId), sixteen.minusHours(1), sixteen.plusHours(1))).isEqualTo(1);
        assertThat(repo.countOverlapping(restaurantId, List.of(tableId), sixteen.plusHours(1), sixteen.plusHours(3))).isEqualTo(2);
        assertThat(repo.countOverlapping(restaurantId, List.of(tableId), sixteen.plusHours(4), sixteen.plusHours(6))).isZero();
        assertThat(repo.getOverlapping(restaurantId, sixteen.plusHours(1), sixteen.plusHours(2)))
                .extracting(ReservationEntity::getReservationId).containsExactly(reservationId);
    }

    @Test
    public void aReservationOfTheSameTableInAnotherRestaurantDoesNotCount() {
        LocalDateTime sixteen = LocalDateTime.now().withHour(16).withMinute(0).withSecond(0).withNano(0);

        assertThat(repo.countOverlapping(restaurantId + 1, List.of(tableId), sixteen, sixteen.plusHours(2))).isZero();
        assertThat(repo.getOverlapping(restaurantId + 1, sixteen, sixteen.plusHours(2))).isEmpty();
    }

    @Test
    public void getReservationFromGivenDateAndGivenRestaurantId() {
        //given
        LocalDateTime from = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime to = LocalDateTime.now().withHour(23).withMinute(59).withSecond(59).withNano(0);
        //when
        List<ReservationEntity> reservations = repo.getReservationsFromDate(from, to, restaurantId);
        //then
        assertThat(reservations).hasSize(2);
        assertThat(reservations.get(0).getFromHour().toLocalDate()).isEqualTo(LocalDate.now());
        assertThat(reservations.get(0).getToHour().toLocalDate()).isEqualTo(LocalDate.now());
        assertThat(reservations.get(1).getToHour().toLocalDate()).isEqualTo(LocalDate.now());
        assertThat(reservations.get(1).getToHour().toLocalDate()).isEqualTo(LocalDate.now());
    }

    @Test
    public void getEmptyReservationListFromGivenDate() {
        //given
        LocalDateTime from = LocalDateTime.now().minusDays(1).withHour(0).withMinute(0)
                .withSecond(0).withNano(0);
        LocalDateTime to = LocalDateTime.now().minusDays(1).withHour(23).withMinute(59)
                .withSecond(59).withNano(0);
        //when
        List<ReservationEntity> reservations = repo.getReservationsFromDate(from, to, restaurantId);
        //then
        assertThat(reservations).hasSize(0);
    }

    private <T> T random(Class<T> type) {
        return Instancio.of(type)
                .withSetting(Keys.STRING_MIN_LENGTH, 3).withSetting(Keys.STRING_MAX_LENGTH, 3)
                .withSetting(Keys.COLLECTION_MIN_SIZE, 1).withSetting(Keys.COLLECTION_MAX_SIZE, 3)
                .withSetting(Keys.JPA_ENABLED, true)
                .ignore(fields().annotated(GeneratedValue.class))
                .ignore(fields().annotated(OneToMany.class))
                .lenient()
                .withSeed(seed++)
                .create();
    }

    private RestaurantEntity saveRestaurant() {
        return restaurantRepo.save(random(RestaurantEntity.class));
    }

    private ReservationEntity saveReservation(int from, int to) {
        ReservationEntity reservation = random(ReservationEntity.class);
        reservation.setTables(null);
        reservation.setFromHour(LocalDateTime.now().withHour(from).withMinute(0).withSecond(0).withNano(0));
        reservation.setToHour(LocalDateTime.now().withHour(to).withMinute(0).withSecond(0).withNano(0));
        return reservationRepo.save(reservation);
    }

    private FoodTableEntity saveTable() {
        FoodTableEntity table = random(FoodTableEntity.class);
        return tableRepo.save(table);
    }

    private RestaurantTableEntity saveRestaurantTable(RestaurantEntity restaurant, FoodTableEntity table) {
        RestaurantTableEntity restaurantTableEntity = random(RestaurantTableEntity.class);
        restaurantTableEntity.setRestaurantTableId(new RestaurantTableId(restaurant.getRestaurantId(), table.getTableId()));
        restaurantTableEntity.setRestaurant(restaurant);
        restaurantTableEntity.setTable(table);
        restaurantTableEntity.setReservationTables(null);
        return restaurantTableEntityRepo.save(restaurantTableEntity);
    }

    private ReservationTableEntity saveReservationTable(RestaurantTableEntity restaurantTableEntity,
                                                        ReservationEntity reservation) {
        ReservationTableEntity reservationTableEntity = random(ReservationTableEntity.class);
        reservationTableEntity.getReservationTableId()
                .setReservationId(reservation.getReservationId());
        reservationTableEntity.getReservationTableId()
                .setTableId(restaurantTableEntity.getRestaurantTableId());
        reservationTableEntity.setReservation(reservation);
        reservationTableEntity.setRestaurantTable(restaurantTableEntity);
        return repo.save(reservationTableEntity);
    }
}
