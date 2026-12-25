package pl.restaurant.restaurantservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.business.exception.ReservationAlreadyExistsException;
import pl.restaurant.restaurantservice.business.exception.TableNotFoundException;
import pl.restaurant.restaurantservice.business.service.ReservationService;
import pl.restaurant.testdatabase.PostgresTest;

import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;

@SpringBootTest
@ActiveProfiles("test")
class SimultaneousBookingTest extends PostgresTest {
    private static final LocalDate DAY = LocalDate.now().plusDays(7);

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private JdbcTemplate jdbc;

    @MockitoBean
    private RabbitTemplate rabbitTemplate;

    private final ExecutorService guests = Executors.newFixedThreadPool(2);
    private Long restaurantId;
    private Long tableId;

    @BeforeEach
    void aRestaurantWithOneTable() {
        Long addressId = jdbc.queryForObject("""
                insert into restaurant.address (city, street, house_nr, flat_nr, postcode)
                values ('Kraków', 'Długa', '2', '3', '30-001') returning address_id""", Long.class);
        restaurantId = jdbc.queryForObject("""
                insert into restaurant.restaurant (email, phone_nr, delivery_fee, minimal_delivery_price, address_id)
                values ('kontakt@example.test', '123456789', 5, 30, ?) returning restaurant_id""", Long.class, addressId);
        jdbc.update("insert into restaurant.opening_hour (restaurant_id, week_day_nr, from_hour, to_hour) values (?, ?, '12:00', '18:00')",
                restaurantId, DAY.getDayOfWeek().getValue());
        tableId = jdbc.queryForObject("insert into restaurant.food_table (seats_nr) values (4) returning table_id", Long.class);
        jdbc.update("insert into restaurant.restaurant_tables (restaurant_id, table_id) values (?, ?)", restaurantId, tableId);
    }

    @AfterEach
    void clear() {
        guests.shutdownNow();
        jdbc.execute("""
                truncate restaurant.reservation_tables, restaurant.reservation, restaurant.restaurant_tables,
                restaurant.food_table, restaurant.opening_hour, restaurant.restaurant, restaurant.address""");
    }

    @Test
    void ofTwoBookingsOfOneTableAtTheSameMomentOnlyOneSucceeds() throws Exception {
        CountDownLatch firstIsBooking = new CountDownLatch(1);
        CountDownLatch secondIsDone = new CountDownLatch(1);
        doAnswer(call -> {
            firstIsBooking.countDown();
            return secondIsDone.await(1, TimeUnit.SECONDS);
        }).when(rabbitTemplate).convertAndSend(anyString(), any(Object.class));

        Future<?> first = guests.submit(() -> reservationService.addReservation(reservation(tableId)));
        assertThat(firstIsBooking.await(10, TimeUnit.SECONDS)).isTrue();
        Future<?> second = guests.submit(() -> {
            try {
                reservationService.addReservation(reservation(tableId));
            } finally {
                secondIsDone.countDown();
            }
        });

        first.get(10, TimeUnit.SECONDS);
        assertThatThrownBy(() -> second.get(10, TimeUnit.SECONDS)).isInstanceOf(ExecutionException.class)
                .hasCauseInstanceOf(ReservationAlreadyExistsException.class);
        assertThat(jdbc.queryForObject("select count(*) from restaurant.reservation", Integer.class)).isEqualTo(1);
    }

    @Test
    void aTableTheRestaurantDoesNotHaveIsRefused() {
        assertThatThrownBy(() -> reservationService.addReservation(reservation(tableId + 1)))
                .isInstanceOf(TableNotFoundException.class);
    }

    private Reservation reservation(Long table) {
        return Reservation.builder().restaurantId(restaurantId).name("Jan").surname("Kowalski").phoneNr("600700800")
                .email("jan@example.com").fromHour(DAY.atTime(14, 0)).peopleNr(2).tableIds(List.of(table)).build();
    }
}
