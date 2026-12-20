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
import pl.restaurant.restaurantservice.api.request.OpeningHour;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.business.exception.CannotDeleteReservationException;
import pl.restaurant.restaurantservice.business.service.ReservationService;
import pl.restaurant.restaurantservice.business.service.RestaurantService;
import pl.restaurant.restaurantservice.config.MutableClock;
import pl.restaurant.restaurantservice.data.entity.AddressEntity;
import pl.restaurant.restaurantservice.data.entity.OpeningHourEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.repository.OpeningHourRepo;
import pl.restaurant.restaurantservice.data.repository.ReservationRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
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
    private Validator validator;

    @AfterEach
    void clear() {
        reservationRepo.deleteAll();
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
        Long id = reservationRepo.save(reservation(LocalDateTime.parse(slot))).getReservationId();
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
    void openingHoursAreShownOnTheRestaurantsDay() {
        RestaurantEntity restaurant = restaurantRepo.save(RestaurantEntity.builder()
                .email("kontakt@example.test").phoneNr("123456789")
                .deliveryFee(new BigDecimal("5.00")).minimalDeliveryPrice(new BigDecimal("30.00"))
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3")
                        .postcode("30-001").build())
                .build());
        openingHourRepo.save(OpeningHourEntity.builder().restaurant(restaurant).weekDayNr(6)
                .fromHour(LocalTime.of(12, 0)).toHour(LocalTime.of(22, 0)).build());
        clock.set(Instant.parse("2026-12-18T23:30:00Z"));

        List<OpeningHour> hours = restaurantService.getRestaurantInfo(restaurant.getRestaurantId()).getOpeningHours();

        assertThat(hours).extracting(OpeningHour::getFromHour).containsExactly(LocalDateTime.parse("2026-12-19T12:00:00"));
        assertThat(hours).extracting(OpeningHour::getToHour).containsExactly(LocalDateTime.parse("2026-12-19T22:00:00"));
    }

    @Test
    void aReservationKeepsItsWallClockTimeInTheDatabase() {
        Long id = reservationRepo.save(reservation(LocalDateTime.parse("2026-10-25T02:30:00"))).getReservationId();

        assertThat(reservationRepo.findById(id).orElseThrow().getFromHour())
                .isEqualTo(LocalDateTime.parse("2026-10-25T02:30:00"));
    }

    private static ReservationEntity reservation(LocalDateTime fromHour) {
        return ReservationEntity.builder()
                .name("Anna").surname("Nowak").email("anna@example.test").phoneNr("123456789")
                .fromHour(fromHour).toHour(fromHour.plusHours(2))
                .build();
    }
}
