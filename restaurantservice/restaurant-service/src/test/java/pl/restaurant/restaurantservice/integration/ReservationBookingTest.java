package pl.restaurant.restaurantservice.integration;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.api.response.AvailableHour;
import pl.restaurant.restaurantservice.business.exception.ReservationAlreadyExistsException;
import pl.restaurant.restaurantservice.business.exception.ReservationSlotNotOfferedException;
import pl.restaurant.restaurantservice.business.service.ReservationService;
import pl.restaurant.restaurantservice.data.entity.AddressEntity;
import pl.restaurant.restaurantservice.data.entity.FoodTableEntity;
import pl.restaurant.restaurantservice.data.entity.OpeningHourEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableId;
import pl.restaurant.restaurantservice.data.repository.OpeningHourRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantTableEntityRepo;
import pl.restaurant.restaurantservice.data.repository.TableRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class ReservationBookingTest extends PostgresTest {
    private static final LocalDate DAY = LocalDate.now().plusDays(7);

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private RestaurantRepo restaurantRepo;

    @Autowired
    private OpeningHourRepo openingHourRepo;

    @Autowired
    private TableRepo tableRepo;

    @Autowired
    private RestaurantTableEntityRepo restaurantTableRepo;

    @Autowired
    private EntityManager entityManager;

    @MockitoBean
    private RabbitTemplate rabbitTemplate;

    private Long tableId;
    private Long restaurantId;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @BeforeEach
    void aRestaurantOpenFromTwelveToEighteenWithOneTable() {
        tableId = tableRepo.save(new FoodTableEntity(null, 4)).getTableId();
        restaurantId = restaurantWithTheTable();
    }

    @Test
    void aBookedSlotIsNoLongerOfferedNorAcceptedAgain() {
        reservationService.addReservation(reservation(restaurantId, DAY.atTime(14, 0)));
        startAnotherRequest();

        assertThat(offeredHours(restaurantId)).containsExactly(12, 16);
        assertThatThrownBy(() -> reservationService.addReservation(reservation(restaurantId, DAY.atTime(14, 0))))
                .isInstanceOf(ReservationAlreadyExistsException.class);
    }

    @Test
    void theSameTableOfAnotherRestaurantStaysFree() {
        Long otherRestaurantId = restaurantWithTheTable();
        reservationService.addReservation(reservation(restaurantId, DAY.atTime(14, 0)));
        startAnotherRequest();

        assertThat(offeredHours(otherRestaurantId)).containsExactly(12, 14, 16);
        reservationService.addReservation(reservation(otherRestaurantId, DAY.atTime(14, 0)));
    }

    @Test
    void aTimeThatIsNotAnOfferedSlotIsRefused() {
        for (LocalDateTime time : List.of(DAY.atTime(13, 0), DAY.atTime(18, 0), DAY.atTime(3, 0))) {
            assertThatThrownBy(() -> reservationService.addReservation(reservation(restaurantId, time)))
                    .isInstanceOf(ReservationSlotNotOfferedException.class)
                    .hasMessage("errors.reservation.notOffered");
        }
    }

    @Test
    void theDaysReservationsOfAllRestaurantsSayWhereEachIsInTheOrderTheyStart() {
        Long otherRestaurantId = restaurantWithTheTable();
        reservationService.addReservation(reservation(restaurantId, DAY.atTime(16, 0)));
        reservationService.addReservation(reservation(otherRestaurantId, DAY.atTime(12, 0)));
        startAnotherRequest();

        assertThat(reservationService.getReservations(DAY, null))
                .extracting(info -> info.getRestaurant().getRestaurantId(), info -> info.getFromHour().getHour())
                .containsExactly(tuple(otherRestaurantId, 12), tuple(restaurantId, 16));
        assertThat(reservationService.getReservations(DAY, restaurantId))
                .extracting(info -> info.getRestaurant().getStreet()).containsExactly("Długa");
    }

    private void startAnotherRequest() {
        entityManager.flush();
        entityManager.clear();
    }

    private List<Integer> offeredHours(Long restaurant) {
        return reservationService.getAvailableHours(restaurant, DAY, 2).stream()
                .map(AvailableHour::getHour).map(LocalDateTime::getHour).toList();
    }

    private Long restaurantWithTheTable() {
        RestaurantEntity restaurant = restaurantRepo.save(RestaurantEntity.builder()
                .email("kontakt@example.test").phoneNr("123456789")
                .deliveryFee(new BigDecimal("5.00")).minimalDeliveryPrice(new BigDecimal("30.00"))
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3")
                        .postcode("30-001").build())
                .build());
        openingHourRepo.save(OpeningHourEntity.builder().restaurant(restaurant)
                .weekDayNr(DAY.getDayOfWeek().getValue())
                .fromHour(LocalTime.of(12, 0)).toHour(LocalTime.of(18, 0)).build());
        restaurantTableRepo.save(RestaurantTableEntity.builder()
                .restaurantTableId(new RestaurantTableId(restaurant.getRestaurantId(), tableId))
                .restaurant(restaurant).table(tableRepo.getReferenceById(tableId)).build());
        return restaurant.getRestaurantId();
    }

    private Reservation reservation(Long restaurant, LocalDateTime fromHour) {
        return Reservation.builder().restaurantId(restaurant).name("Jan").surname("Kowalski").phoneNr("600700800")
                .email("jan@example.com").fromHour(fromHour).peopleNr(2).tableIds(List.of(tableId)).build();
    }
}
