package pl.restaurant.orderservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.api.response.chart.ChartData;
import pl.restaurant.orderservice.api.response.chart.ChartName;
import pl.restaurant.orderservice.api.response.chart.PeriodType;
import pl.restaurant.orderservice.api.request.OrderFilters;
import pl.restaurant.orderservice.api.response.ActiveOrder;
import pl.restaurant.orderservice.api.response.OrderShortInfo;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakClient;
import pl.restaurant.orderservice.business.service.client.MenuServiceClient;
import pl.restaurant.orderservice.business.service.order.OnlineOrderServiceImpl;
import pl.restaurant.orderservice.business.service.order.OrderService;
import pl.restaurant.orderservice.business.service.order.RestaurantOrderService;
import pl.restaurant.orderservice.business.service.statistic.StatisticService;
import pl.restaurant.orderservice.config.MutableClock;
import pl.restaurant.orderservice.data.entity.AddressEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderMealEntity;
import pl.restaurant.orderservice.data.entity.OrderMealId;
import pl.restaurant.orderservice.data.entity.PaymentMethod;
import pl.restaurant.orderservice.data.entity.RestaurantOrderEntity;
import pl.restaurant.orderservice.data.repository.OnlineOrderMealRepo;
import pl.restaurant.orderservice.data.repository.OnlineOrderRepo;
import pl.restaurant.orderservice.data.repository.RestaurantOrderRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(OrderTimesTest.ClockConfiguration.class)
public class OrderTimesTest extends PostgresTest {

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
    private StatisticService statisticService;

    @Autowired
    private RestaurantOrderService restaurantOrderService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private OnlineOrderServiceImpl onlineOrderService;

    @Autowired
    private RestaurantOrderRepo restaurantOrderRepo;

    @Autowired
    private OnlineOrderRepo onlineOrderRepo;

    @Autowired
    private OnlineOrderMealRepo onlineOrderMealRepo;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JsonMapper jsonMapper;

    @MockitoBean
    private MenuServiceClient menuClient;

    @MockitoBean
    private KeycloakClient keycloakClient;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @AfterEach
    void clear() {
        restaurantOrderRepo.deleteAll();
        onlineOrderMealRepo.deleteAll();
        onlineOrderRepo.deleteAll();
    }

    @Test
    void todayStartsAtMidnightPolishTimeInWinter() {
        clock.set(Instant.parse("2026-12-18T23:30:00Z"));
        deliveredRestaurantOrder(Instant.parse("2026-12-18T23:10:00Z"));
        deliveredRestaurantOrder(Instant.parse("2026-12-18T22:50:00Z"));

        assertThat(statisticService.getTodayDeliveredOrders(1L)).isEqualTo(1);
    }

    @Test
    void todayStartsAtMidnightPolishTimeInSummer() {
        clock.set(Instant.parse("2026-07-14T22:30:00Z"));
        deliveredRestaurantOrder(Instant.parse("2026-07-14T22:10:00Z"));
        deliveredRestaurantOrder(Instant.parse("2026-07-14T21:50:00Z"));

        assertThat(statisticService.getTodayDeliveredOrders(1L)).isEqualTo(1);
    }

    @Test
    void anOrderAtMidnightAndOneInTheLastSecondCountOnTheirDay() {
        Instant midnight = Instant.parse("2026-12-17T23:00:00Z");
        Instant lastMoment = Instant.parse("2026-12-18T22:59:59.500Z");
        Instant nextMidnight = Instant.parse("2026-12-18T23:00:00Z");
        List.of(midnight, lastMoment, nextMidnight).forEach(this::deliveredRestaurantOrder);
        GenerateChartOptions day = new GenerateChartOptions();
        day.setChartName(ChartName.COMPARE_ORDERS_AMOUNT);
        day.setPeriodType(PeriodType.DAY);
        day.setPeriod("2026-12-18");
        OrderFilters filters = new OrderFilters(1L, null, OrderType.RESTAURANT, LocalDate.parse("2026-12-18"),
                true, null, 0);

        assertThat(statisticService.getStatistics(day).getSeries())
                .filteredOn(value -> value.getName().equals(OrderType.RESTAURANT.name()))
                .extracting(ChartData::getValue).containsExactly(2L);
        assertThat(restaurantOrderService.getOrderList(filters, PageRequest.of(0, 10)).getContent())
                .extracting(OrderShortInfo::getOrderDate).containsExactlyInAnyOrder(midnight, lastMoment);
    }

    @Test
    void theOrderListOfADayHoldsTheOrdersOfThatPolishDay() {
        RestaurantOrderEntity afterMidnight = deliveredRestaurantOrder(Instant.parse("2026-12-18T23:10:00Z"));
        deliveredRestaurantOrder(Instant.parse("2026-12-18T22:50:00Z"));
        OrderFilters filters = new OrderFilters(1L, null, OrderType.RESTAURANT, LocalDate.parse("2026-12-19"),
                true, null, 0);

        List<OrderShortInfo> orders = restaurantOrderService.getOrderList(filters, PageRequest.of(0, 10)).getContent();

        assertThat(orders).extracting(OrderShortInfo::getId).containsExactly(afterMidnight.getOrderId());
    }

    @Test
    void eachOrderListNamesTheTypeOfItsOrders() {
        Instant orderDate = Instant.parse("2026-12-18T17:00:00Z");
        restaurantOrderRepo.save(restaurantOrder(orderDate, null));
        onlineOrderRepo.save(unpaidOnlineOrder(orderDate, orderDate.plusSeconds(1800)));

        List<OrderType> types = List.of(OrderType.RESTAURANT, OrderType.ONLINE);

        assertThat(types).allSatisfy(type -> assertThat(orderService
                .getOrderList(new OrderFilters(1L, null, type, null, null, null, 0)).getOrders())
                .extracting(OrderShortInfo::getType).containsExactly(type));
        assertThat(types).allSatisfy(type -> assertThat(orderService
                .getOrderList(new OrderFilters(1L, null, type, null, true, null, 0)).getOrders()).isEmpty());
    }

    @Test
    void completingAnOrderStampsTheMomentOfTheClock() {
        RestaurantOrderEntity order = restaurantOrderRepo.save(restaurantOrder(Instant.parse("2026-12-18T17:00:00Z"), null));
        clock.set(Instant.parse("2026-12-18T17:25:30.120Z"));

        restaurantOrderService.completeOrder(order.getOrderId());

        assertThat(restaurantOrderRepo.findById(order.getOrderId()).orElseThrow().getDeliveryDate())
                .isEqualTo(Instant.parse("2026-12-18T17:25:30.120Z"));
    }

    @Test
    void anUnpaidOrderIsRolledBackExactlyWhenItsDeadlinePassesAlsoWhenTheClocksGoBack() {
        when(keycloakClient.accessToken()).thenReturn("access");
        OnlineOrderEntity order = onlineOrderRepo.save(unpaidOnlineOrder(Instant.parse("2026-10-25T00:45:00Z"),
                Instant.parse("2026-10-25T01:15:00Z")));
        onlineOrderMealRepo.save(OnlineOrderMealEntity.builder().id(new OrderMealId(order.getOrderId(), 1)).order(order)
                .mealName("Pomidorowa").price(new BigDecimal("20.00")).quantity(1).build());

        clock.set(Instant.parse("2026-10-25T01:14:59.999Z"));
        onlineOrderService.checkIfOrderWasPaid();
        assertThat(onlineOrderRepo.findById(order.getOrderId())).isPresent();

        clock.set(Instant.parse("2026-10-25T01:15:00Z"));
        onlineOrderService.checkIfOrderWasPaid();
        assertThat(onlineOrderRepo.findById(order.getOrderId())).isEmpty();
    }

    @Test
    void anUnpaidOrderWithoutMealsIsRolledBackToo() {
        when(keycloakClient.accessToken()).thenReturn("access");
        OnlineOrderEntity order = onlineOrderRepo.save(unpaidOnlineOrder(Instant.parse("2026-12-18T11:30:00Z"),
                Instant.parse("2026-12-18T12:00:00Z")));

        clock.set(Instant.parse("2026-12-18T12:00:00Z"));
        onlineOrderService.checkIfOrderWasPaid();

        assertThat(onlineOrderRepo.findById(order.getOrderId())).isEmpty();
    }

    @Test
    void orderTimesGoOutAsUtcWithAZ() {
        ActiveOrder order = ActiveOrder.builder().id(1L).orderType(OrderType.ONLINE)
                .orderDate(Instant.parse("2026-12-18T17:30:00.348Z")).build();

        assertThat(jsonMapper.writeValueAsString(order)).contains("\"orderDate\":\"2026-12-18T17:30:00.348Z\"");
    }

    @Test
    void orderTimesAreStoredInUtcAndReadBackAsTheSameMoments() {
        Instant first = Instant.parse("2026-10-25T00:30:00.123Z");
        Instant second = Instant.parse("2026-10-25T01:30:00.123Z");
        Long firstId = deliveredRestaurantOrder(first).getOrderId();
        Long secondId = deliveredRestaurantOrder(second).getOrderId();

        assertThat(restaurantOrderRepo.findById(firstId).orElseThrow().getOrderDate()).isEqualTo(first);
        assertThat(restaurantOrderRepo.findById(secondId).orElseThrow().getOrderDate()).isEqualTo(second);
        assertThat(jdbcTemplate.queryForList("select to_char(order_date at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US') "
                + "from orders.restaurant_order order by order_date", String.class))
                .containsExactly("2026-10-25 00:30:00.123000", "2026-10-25 01:30:00.123000");
    }

    private RestaurantOrderEntity deliveredRestaurantOrder(Instant orderDate) {
        return restaurantOrderRepo.save(restaurantOrder(orderDate, orderDate.plusSeconds(600)));
    }

    private static RestaurantOrderEntity restaurantOrder(Instant orderDate, Instant deliveryDate) {
        return RestaurantOrderEntity.builder()
                .restaurantId(1L)
                .tableId(1L)
                .orderDate(orderDate)
                .deliveryDate(deliveryDate)
                .price(new BigDecimal("20.00"))
                .build();
    }

    private static OnlineOrderEntity unpaidOnlineOrder(Instant orderDate, Instant timeToPaid) {
        return OnlineOrderEntity.builder()
                .restaurantId(1L)
                .name("Anna")
                .surname("Nowak")
                .email("anna@example.test")
                .phoneNr("123456789")
                .orderDate(orderDate)
                .timeToPaid(timeToPaid)
                .isPaid(false)
                .paymentMethod(PaymentMethod.PAYU)
                .price(new BigDecimal("20.00"))
                .meals(new HashSet<>())
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3")
                        .postcode("30-001").build())
                .build();
    }
}
