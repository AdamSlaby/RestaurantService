package pl.restaurant.restaurantservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.postgresql.PostgreSQLContainer;
import pl.restaurant.restaurantservice.data.entity.AddressEntity;
import pl.restaurant.restaurantservice.data.entity.OpeningHourEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.repository.OpeningHourRepo;
import pl.restaurant.restaurantservice.data.repository.ReservationRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.properties.hibernate.hbm2ddl.create_namespaces=false"})
@ActiveProfiles("test")
class RestaurantSchemaTest {
    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18");

    static {
        POSTGRES.start();
    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private RestaurantRepo restaurantRepo;

    @Autowired
    private OpeningHourRepo openingHourRepo;

    @Autowired
    private ReservationRepo reservationRepo;

    @Test
    void theMigrationsCreateTheRestaurantSchemaThatTheEntitiesExpect() {
        assertThat(jdbcTemplate.queryForList(
                "select table_name from information_schema.tables where table_schema = 'restaurant' order by table_name",
                String.class)).containsExactly("address", "flyway_schema_history", "food_table", "opening_hour",
                "reservation", "reservation_tables", "restaurant", "restaurant_tables");
        assertThat(jdbcTemplate.queryForList(
                "select version from restaurant.flyway_schema_history where success and version is not null order by installed_rank",
                String.class)).containsExactly("1");
    }

    @Test
    void wallClockTimesAreStoredAndReadBackUnchanged() {
        RestaurantEntity restaurant = restaurantRepo.save(RestaurantEntity.builder()
                .email("kontakt@example.test").phoneNr("123456789")
                .deliveryFee(new BigDecimal("5.00")).minimalDeliveryPrice(new BigDecimal("30.00"))
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3")
                        .postcode("30-001").build())
                .build());
        OpeningHourEntity hour = openingHourRepo.save(OpeningHourEntity.builder().restaurant(restaurant).weekDayNr(1)
                .fromHour(LocalTime.of(12, 0)).toHour(LocalTime.of(22, 0)).build());
        ReservationEntity reservation = reservationRepo.save(ReservationEntity.builder()
                .name("Anna").surname("Nowak").email("anna@example.test").phoneNr("123456789")
                .fromHour(LocalDateTime.parse("2026-10-25T02:30:00")).toHour(LocalDateTime.parse("2026-10-25T04:30:00"))
                .build());

        assertThat(openingHourRepo.findById(hour.getHourId()).orElseThrow().getFromHour()).isEqualTo(LocalTime.of(12, 0));
        assertThat(reservationRepo.findById(reservation.getReservationId()).orElseThrow().getFromHour())
                .isEqualTo(LocalDateTime.parse("2026-10-25T02:30:00"));
        assertThat(jdbcTemplate.queryForObject("select from_hour::text from restaurant.reservation where reservation_id = ?",
                String.class, reservation.getReservationId())).isEqualTo("2026-10-25 02:30:00");
        reservationRepo.deleteAll();
        openingHourRepo.deleteAll();
        restaurantRepo.deleteAll();
    }
}
