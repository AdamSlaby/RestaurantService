package pl.restaurant.restaurantservice.integration;

import jakarta.validation.Validator;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.restaurantservice.api.request.OpeningHour;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.business.exception.CannotDeleteReservationException;
import pl.restaurant.restaurantservice.business.service.ReservationService;
import pl.restaurant.restaurantservice.business.service.RestaurantService;
import pl.restaurant.restaurantservice.config.MutableClock;
import pl.restaurant.restaurantservice.data.entity.AddressEntity;
import pl.restaurant.restaurantservice.data.entity.FoodTableEntity;
import pl.restaurant.restaurantservice.data.entity.OpeningHourEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationTableEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationTableId;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableId;
import pl.restaurant.restaurantservice.data.repository.OpeningHourRepo;
import pl.restaurant.restaurantservice.data.repository.ReservationRepo;
import pl.restaurant.restaurantservice.data.repository.ReservationTableRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantTableEntityRepo;
import pl.restaurant.restaurantservice.data.repository.TableRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Import(RestaurantTimesTest.ClockConfiguration.class)
public class RestaurantTimesTest extends PostgresTest {

    @TestConfiguration
    static class ClockConfiguration {
        @Bean
        MutableClock clock() {
            return new MutableClock(Instant.parse("2026-12-18T12:00:00Z"));
        }
    }

    @Autowired
    private MutableClock clock;

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private RestaurantService restaurantService;

    @Autowired
    private ReservationRepo reservationRepo;

    @Autowired
    private RestaurantRepo restaurantRepo;

    @Autowired
    private OpeningHourRepo openingHourRepo;

    @Autowired
    private TableRepo tableRepo;

    @Autowired
    private RestaurantTableEntityRepo restaurantTableRepo;

    @Autowired
    private ReservationTableRepo reservationTableRepo;

    @Autowired
    private Validator validator;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @AfterEach
    void clear() {
        reservationRepo.deleteAll();
        restaurantTableRepo.deleteAll();
        tableRepo.deleteAll();
        openingHourRepo.deleteAll();
        restaurantRepo.deleteAll();
    }

    @ParameterizedTest(name = "at {0} a reservation at {1} can be cancelled: {2}")
    @CsvSource({
            "2026-12-18T17:59:59Z, 2026-12-18T19:00:00, true",
            "2026-12-18T18:00:01Z, 2026-12-18T19:00:00, false",
            "2026-07-14T16:59:59Z, 2026-07-14T19:00:00, true",
            "2026-07-14T17:00:01Z, 2026-07-14T19:00:00, false"
    })
    void aReservationCanBeCancelledUntilItStartsOnTheRestaurantsClock(String now, String slot, boolean allowed) {
        Long id = reservationOfATable(LocalDateTime.parse(slot));
        clock.set(Instant.parse(now));

        if (allowed) {
            reservationService.deleteReservation(id);
            assertThat(reservationRepo.findById(id)).isEmpty();
        } else {
            assertThatThrownBy(() -> reservationService.deleteReservation(id))
                    .isInstanceOf(CannotDeleteReservationException.class);
            assertThat(reservationRepo.findById(id)).isPresent();
        }
    }

    @ParameterizedTest(name = "at {0} a booking for {1} is accepted: {2}")
    @CsvSource({
            "2026-12-18T17:30:00Z, 2026-12-18T19:00:00, true",
            "2026-12-18T18:30:00Z, 2026-12-18T19:00:00, false",
            "2026-07-14T16:30:00Z, 2026-07-14T19:00:00, true",
            "2026-07-14T17:30:00Z, 2026-07-14T19:00:00, false"
    })
    void aBookingMustBeInTheFutureOnTheRestaurantsClock(String now, String slot, boolean accepted) {
        clock.set(Instant.parse(now));
        Reservation booking = new Reservation();
        booking.setFromHour(LocalDateTime.parse(slot));

        assertThat(validator.validateProperty(booking, "fromHour").isEmpty()).isEqualTo(accepted);
    }

    @Test
    void openingHoursAreTheRestaurantsTimesWithoutADay() {
        RestaurantEntity restaurant = restaurant();
        openingHourRepo.save(OpeningHourEntity.builder().restaurant(restaurant).weekDayNr(6)
                .fromHour(LocalTime.of(12, 0)).toHour(LocalTime.of(22, 0)).build());

        List<OpeningHour> hours = restaurantService.getRestaurantInfo(restaurant.getRestaurantId()).getOpeningHours();

        assertThat(hours).extracting(OpeningHour::getFromHour).containsExactly(LocalTime.of(12, 0));
        assertThat(hours).extracting(OpeningHour::getToHour).containsExactly(LocalTime.of(22, 0));
    }

    @Test
    void aReservationKeepsItsWallClockTimeInTheDatabase() {
        Long id = reservationRepo.save(reservation(LocalDateTime.parse("2026-10-25T02:30:00"))).getReservationId();

        assertThat(reservationRepo.findById(id).orElseThrow().getFromHour())
                .isEqualTo(LocalDateTime.parse("2026-10-25T02:30:00"));
    }

    private Long reservationOfATable(LocalDateTime fromHour) {
        RestaurantEntity restaurant = restaurant();
        FoodTableEntity table = tableRepo.save(new FoodTableEntity(null, 4));
        RestaurantTableId tableId = new RestaurantTableId(restaurant.getRestaurantId(), table.getTableId());
        RestaurantTableEntity restaurantTable = restaurantTableRepo.save(RestaurantTableEntity.builder()
                .restaurantTableId(tableId).restaurant(restaurant).table(table).build());
        ReservationEntity reservation = reservationRepo.save(reservation(fromHour));
        reservationTableRepo.save(ReservationTableEntity.builder()
                .reservationTableId(new ReservationTableId(reservation.getReservationId(), tableId))
                .reservation(reservation).restaurantTable(restaurantTable).build());
        return reservation.getReservationId();
    }

    private RestaurantEntity restaurant() {
        return restaurantRepo.save(RestaurantEntity.builder()
                .email("kontakt@example.test").phoneNr("123456789")
                .deliveryFee(new BigDecimal("5.00")).minimalDeliveryPrice(new BigDecimal("30.00"))
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3")
                        .postcode("30-001").build())
                .build());
    }

    private static ReservationEntity reservation(LocalDateTime fromHour) {
        return ReservationEntity.builder()
                .name("Anna").surname("Nowak").email("anna@example.test").phoneNr("123456789")
                .fromHour(fromHour).toHour(fromHour.plusHours(2))
                .build();
    }
}
