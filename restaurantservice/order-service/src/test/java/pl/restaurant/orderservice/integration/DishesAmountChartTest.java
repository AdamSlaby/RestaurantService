package pl.restaurant.orderservice.integration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.client.RestTemplate;
import pl.restaurant.orderservice.api.response.chart.ChartData;
import pl.restaurant.orderservice.data.entity.AddressEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderMealEntity;
import pl.restaurant.orderservice.data.entity.OrderMealId;
import pl.restaurant.orderservice.data.entity.PaymentMethod;
import pl.restaurant.orderservice.data.entity.RestaurantOrderEntity;
import pl.restaurant.orderservice.data.entity.RestaurantOrderMealEntity;
import pl.restaurant.orderservice.data.repository.OnlineOrderRepo;
import pl.restaurant.orderservice.data.repository.RestaurantOrderRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

@SuppressWarnings("removal")
@DataJpaTest
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class DishesAmountChartTest extends PostgresTest {
    private static final Instant START = Instant.now().truncatedTo(ChronoUnit.SECONDS).minus(5, ChronoUnit.HOURS);

    @Autowired
    private OnlineOrderRepo onlineOrderRepo;
    @Autowired
    private RestaurantOrderRepo restaurantOrderRepo;
    @MockitoBean
    private RestTemplate restTemplate;

    @BeforeEach
    void fillDatabase() {
        onlineOrderRepo.deleteAll();
        restaurantOrderRepo.deleteAll();
        onlineOrderRepo.save(onlineOrder(1, true, 30));
        onlineOrderRepo.save(onlineOrder(2, true, 60));
        onlineOrderRepo.save(onlineOrder(2, true, 90));
        onlineOrderRepo.save(onlineOrder(2, false, 10));
        onlineOrderRepo.save(onlineOrder(1, true, null));
        restaurantOrderRepo.save(restaurantOrder(1, 20));
        restaurantOrderRepo.save(restaurantOrder(3, 40));
        restaurantOrderRepo.save(restaurantOrder(3, null));
    }

    @Test
    void onlineOrdersCountedByDishesPerOrder() {
        List<ChartData> chart = onlineOrderRepo.getOrdersAmountWithDishesAmountChart(1L, START.minus(1, ChronoUnit.DAYS),
                START.plus(1, ChronoUnit.DAYS));

        assertThat(asMap(chart)).isEqualTo(Map.of("1", 1L, "2", 2L));
    }

    @Test
    void onlineOrdersAverageMinutesByDishesPerOrder() {
        List<ChartData> chart = onlineOrderRepo.getAvgCompletionTimeWithDishesAmountChart(1L, START.minus(1, ChronoUnit.DAYS),
                START.plus(1, ChronoUnit.DAYS));

        assertThat(asMap(chart)).isEqualTo(Map.of("1", 30L, "2", 75L));
    }

    @Test
    void restaurantOrdersCountedByDishesPerOrder() {
        List<ChartData> chart = restaurantOrderRepo.getOrdersAmountWithDishesAmountChart(1L, START.minus(1, ChronoUnit.DAYS),
                START.plus(1, ChronoUnit.DAYS));

        assertThat(asMap(chart)).isEqualTo(Map.of("1", 1L, "3", 1L));
    }

    @Test
    void restaurantOrdersAverageMinutesByDishesPerOrder() {
        List<ChartData> chart = restaurantOrderRepo.getAvgCompletionTimeWithDishesAmountChart(null,
                START.minus(1, ChronoUnit.DAYS), START.plus(1, ChronoUnit.DAYS));

        assertThat(asMap(chart)).isEqualTo(Map.of("1", 20L, "3", 40L));
    }

    private static Map<String, Long> asMap(List<ChartData> chart) {
        return chart.stream().collect(Collectors.toMap(ChartData::getName, ChartData::getValue));
    }

    private static OnlineOrderEntity onlineOrder(int dishes, boolean paid, Integer minutesToDeliver) {
        OnlineOrderEntity order = OnlineOrderEntity.builder()
                .restaurantId(1L)
                .name("Anna")
                .surname("Nowak")
                .email("anna@example.test")
                .phoneNr("123456789")
                .orderDate(START)
                .deliveryDate(minutesToDeliver == null ? null : START.plus(minutesToDeliver, ChronoUnit.MINUTES))
                .isPaid(paid)
                .paymentMethod(PaymentMethod.CASH)
                .price(new BigDecimal("20.00"))
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3")
                        .postcode("30-001").build())
                .build();
        Set<OnlineOrderMealEntity> meals = new HashSet<>();
        for (int meal = 1; meal <= dishes; meal++) {
            meals.add(OnlineOrderMealEntity.builder().id(new OrderMealId(null, meal)).order(order)
                    .mealName("Danie " + meal).price(new BigDecimal("10.00")).quantity(2).build());
        }
        order.setMeals(meals);
        return order;
    }

    private static RestaurantOrderEntity restaurantOrder(int dishes, Integer minutesToDeliver) {
        RestaurantOrderEntity order = RestaurantOrderEntity.builder()
                .restaurantId(1L)
                .tableId(1L)
                .orderDate(START)
                .deliveryDate(minutesToDeliver == null ? null : START.plus(minutesToDeliver, ChronoUnit.MINUTES))
                .price(new BigDecimal("20.00"))
                .build();
        Set<RestaurantOrderMealEntity> meals = new HashSet<>();
        for (int meal = 1; meal <= dishes; meal++) {
            meals.add(RestaurantOrderMealEntity.builder().id(new OrderMealId(null, meal)).order(order)
                    .mealName("Danie " + meal).price(new BigDecimal("10.00")).quantity(2).build());
        }
        order.setMeals(meals);
        return order;
    }
}
