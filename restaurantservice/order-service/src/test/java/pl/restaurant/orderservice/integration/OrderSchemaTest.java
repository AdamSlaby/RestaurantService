package pl.restaurant.orderservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.postgresql.PostgreSQLContainer;
import pl.restaurant.orderservice.data.entity.OrderMealId;
import pl.restaurant.orderservice.data.entity.RestaurantOrderEntity;
import pl.restaurant.orderservice.data.entity.RestaurantOrderMealEntity;
import pl.restaurant.orderservice.data.repository.RestaurantOrderRepo;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(properties = {
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.properties.hibernate.hbm2ddl.create_namespaces=false"})
@ActiveProfiles("test")
class OrderSchemaTest {
    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18");

    static {
        POSTGRES.start();
    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private RestaurantOrderRepo restaurantOrderRepo;

    @Test
    void theMigrationsCreateTheOrdersSchemaThatTheEntitiesExpect() {
        assertThat(jdbcTemplate.queryForList(
                "select table_name from information_schema.tables where table_schema = 'orders' order by table_name",
                String.class)).containsExactly("address", "flyway_schema_history", "online_order",
                "online_order_meal", "restaurant_order", "restaurant_order_meal");
        assertThat(jdbcTemplate.queryForList(
                "select version from orders.flyway_schema_history where success and version is not null order by installed_rank",
                String.class)).containsExactly("1");
    }

    @Test
    void everyOrderTimeColumnHoldsAMomentWithTimeZone() {
        assertThat(jdbcTemplate.queryForList(
                "select table_name || '.' || column_name || ' ' || data_type || '(' || datetime_precision || ')' "
                        + "from information_schema.columns where table_schema = 'orders' and data_type like 'timestamp%' "
                        + "and table_name <> 'flyway_schema_history' "
                        + "order by table_name, column_name", String.class)).containsExactly(
                "online_order.delivery_date timestamp with time zone(6)",
                "online_order.order_date timestamp with time zone(6)",
                "online_order.time_to_paid timestamp with time zone(6)",
                "restaurant_order.delivery_date timestamp with time zone(6)",
                "restaurant_order.order_date timestamp with time zone(6)");
    }

    @Test
    void anOrderTimeIsStoredAsTheSameMomentInUtc() {
        Instant orderDate = Instant.parse("2026-03-29T00:30:00.123456Z");
        RestaurantOrderEntity order = RestaurantOrderEntity.builder()
                .restaurantId(1L).tableId(2L).orderDate(orderDate).price(new BigDecimal("25.50")).build();
        order.setMeals(Set.of(RestaurantOrderMealEntity.builder().id(new OrderMealId(null, 7)).order(order)
                .mealName("Pierogi").price(new BigDecimal("25.50")).quantity(1).build()));
        Long orderId = restaurantOrderRepo.save(order).getOrderId();

        assertThat(restaurantOrderRepo.findById(orderId).orElseThrow().getOrderDate()).isEqualTo(orderDate);
        assertThat(jdbcTemplate.queryForObject(
                "select to_char(order_date at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US') from orders.restaurant_order where order_id = ?",
                String.class, orderId)).isEqualTo("2026-03-29 00:30:00.123456");
        assertThat(jdbcTemplate.queryForObject(
                "select count(*) from orders.restaurant_order_meal where order_id = ?", Integer.class, orderId))
                .isEqualTo(1);
        jdbcTemplate.update("delete from orders.restaurant_order_meal");
        jdbcTemplate.update("delete from orders.restaurant_order");
    }

    @Test
    void onlyKnownPaymentMethodsAreAccepted() {
        Long addressId = jdbcTemplate.queryForObject(
                "insert into orders.address (city, street, house_nr, flat_nr, postcode) "
                        + "values ('Kraków', 'Długa', '2', '3', '30-001') returning address_id", Long.class);

        assertThatThrownBy(() -> jdbcTemplate.update(
                "insert into orders.online_order (restaurant_id, name, surname, email, phone_nr, address_id, "
                        + "order_date, is_paid, payment_method, price) "
                        + "values (1, 'Jan', 'Kowalski', 'jan@example.com', '123456789', ?, now(), false, 'BLIK', 10)",
                addressId)).isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("online_order_payment_method_ck");
        jdbcTemplate.update("delete from orders.address");
    }
}
