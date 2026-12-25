package pl.restaurant.orderservice.component;

import org.instancio.Instancio;
import org.instancio.settings.Keys;
import jakarta.persistence.GeneratedValue;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.test.web.servlet.client.EntityExchangeResult;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.orderservice.api.response.ActiveOrder;
import pl.restaurant.orderservice.api.response.chart.Chart;
import pl.restaurant.orderservice.api.response.chart.ChartData;
import pl.restaurant.orderservice.data.entity.*;
import pl.restaurant.orderservice.data.repository.OnlineOrderMealRepo;
import pl.restaurant.orderservice.data.repository.OnlineOrderRepo;
import pl.restaurant.orderservice.data.repository.RestaurantOrderMealRepo;
import pl.restaurant.orderservice.data.repository.RestaurantOrderRepo;
import pl.restaurant.security.RestaurantAccess;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URL;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.instancio.Select.fields;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@AutoConfigureRestTestClient
@Import(StatisticControllerTest.FixedClockConfiguration.class)
public class StatisticControllerTest extends PostgresTest {
    private long seed;
    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");

    @TestConfiguration
    static class FixedClockConfiguration {
        @Bean
        @Primary
        public Clock fixedClock() {
            return Clock.fixed(LocalDateTime.of(2026, 6, 15, 12, 30).atZone(WARSAW).toInstant(), ZoneOffset.UTC);
        }
    }

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @Autowired
    private Clock clock;

    @Autowired
    private RestTestClient restTestClient;

    @Autowired
    private OnlineOrderRepo onlineOrderRepo;

    @Autowired
    private OnlineOrderMealRepo onlineOrderMealRepo;

    @Autowired
    private RestaurantOrderRepo restaurantOrderRepo;

    @Autowired
    private RestaurantOrderMealRepo restaurantOrderMealRepo;

    @LocalServerPort
    private int port;

    private URL url;

    @BeforeEach
    public void setUp() throws Exception {
        //online order
        OnlineOrderEntity online = onlineOrderRepo.save(getOnlineOrder(1L, clock.instant()));
        onlineOrderMealRepo.save(getOnlineMeal(online.getOrderId(), 1, online));
        OnlineOrderEntity online2 = onlineOrderRepo.save(getOnlineOrder(1L, clock.instant().minus(1, ChronoUnit.DAYS)));
        onlineOrderMealRepo.save(getOnlineMeal(online2.getOrderId(), 2, online2));
        OnlineOrderEntity online3 = onlineOrderRepo.save(getOnlineOrder(2L, clock.instant()));
        onlineOrderMealRepo.save(getOnlineMeal(online3.getOrderId(), 5, online3));
        //restaurant order
        RestaurantOrderEntity rest1 = restaurantOrderRepo.save(getRestaurantOrder(1L, clock.instant()));
        restaurantOrderMealRepo.save(getRestaurantMeal(rest1.getOrderId(), 3, rest1));
        RestaurantOrderEntity rest2 = restaurantOrderRepo.save(getRestaurantOrder(1L, clock.instant().minus(1, ChronoUnit.DAYS)));
        restaurantOrderMealRepo.save(getRestaurantMeal(rest2.getOrderId(), 4, rest2));
        RestaurantOrderEntity rest3 = restaurantOrderRepo.save(getRestaurantOrder(2L, clock.instant().minus(1, ChronoUnit.DAYS)));
        restaurantOrderMealRepo.save(getRestaurantMeal(rest3.getOrderId(), 6, rest3));
        //restaurant active order
        RestaurantOrderEntity restaurantOrder = getRestaurantOrder(2L, clock.instant());
        restaurantOrder.setDeliveryDate(null);
        RestaurantOrderEntity rest4 = restaurantOrderRepo.save(restaurantOrder);
        restaurantOrderMealRepo.save(getRestaurantMeal(rest4.getOrderId(), 6, rest4));
        this.url = URI.create("http://localhost:" + port + "/").toURL();
    }

    @AfterEach
    public void clear() {
        onlineOrderRepo.deleteAll();
        restaurantOrderRepo.deleteAll();
    }

    @Test
    void theActiveOrdersOfAllRestaurantsAreListedWhenNoneIsChosen() {
        OnlineOrderEntity online = getOnlineOrder(1L, clock.instant());
        online.setDeliveryDate(null);
        onlineOrderRepo.save(online);

        assertThat(activeOrders("active")).hasSize(2);
        assertThat(activeOrders("active?rId=1")).hasSize(1);
    }

    private ActiveOrder[] activeOrders(String path) {
        return restTestClient.get().uri(this.url + path).exchange().expectStatus().isOk()
                .returnResult(ActiveOrder[].class).getResponseBody();
    }

    @Test
    public void getTodayIncomeSuccess() {
        //given
        Long restaurantId = 1L;
        BigDecimal income = BigDecimal.valueOf(40);
        //when
        EntityExchangeResult<BigDecimal> response = restTestClient
                .get().uri(this.url + "statistic/income?rId=" + restaurantId).exchange().returnResult(BigDecimal.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody().compareTo(income)).isEqualTo(0);
    }

    @Test
    public void getTodayIncomeFromAllRestaurantsSuccess() {
        //given
        BigDecimal income = BigDecimal.valueOf(60);
        //when
        EntityExchangeResult<BigDecimal> response = restTestClient
                .get().uri(this.url + "statistic/income").exchange().returnResult(BigDecimal.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody().compareTo(income)).isEqualTo(0);
    }

    @Test
    public void getTodayIncomeSuccessRestaurantIdDoesNotExist() {
        //given
        Long restaurantId = -1L;
        //when
        EntityExchangeResult<BigDecimal> response = restTestClient
                .get().uri(this.url + "statistic/income?rId=" + restaurantId).exchange().returnResult(BigDecimal.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody().compareTo(BigDecimal.ZERO)).isEqualTo(0);
    }

    @Test
    public void getTodayDeliveredOrdersAmountSuccess() {
        //given
        Long restaurantId = 1L;
        int orders = 2;
        //when
        EntityExchangeResult<Integer> response = restTestClient
                .get().uri(this.url + "statistic/orders?rId=" + restaurantId).exchange().returnResult(Integer.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).isEqualTo(orders);
    }

    @Test
    public void getTodayDeliveredOrdersAmountFromAllRestaurantsSuccess() {
        //given
        int orders = 3;
        //when
        EntityExchangeResult<Integer> response = restTestClient
                .get().uri(this.url + "statistic/orders").exchange().returnResult(Integer.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).isEqualTo(orders);
    }

    @Test
    public void getTodayDeliveredOrdersAmountSuccessRestaurantIdDoesNotExist() {
        //given
        Long restaurantId = -1L;
        int orders = 0;
        //when
        EntityExchangeResult<Integer> response = restTestClient
                .get().uri(this.url + "statistic/orders?rId=" + restaurantId).exchange().returnResult(Integer.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).isEqualTo(orders);
    }

    @Test
    public void getTodayDeliveredMealsAmountSuccess() {
        //given
        Long restaurantId = 1L;
        int meals = 2;
        //when
        EntityExchangeResult<Integer> response = restTestClient
                .get().uri(this.url + "statistic/meals?rId=" + restaurantId).exchange().returnResult(Integer.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).isEqualTo(meals);
    }

    @Test
    public void getTodayDeliveredMealsAmountFromAllRestaurantsSuccess() {
        //given
        int meals = 3;
        //when
        EntityExchangeResult<Integer> response = restTestClient
                .get().uri(this.url + "statistic/meals").exchange().returnResult(Integer.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).isEqualTo(meals);
    }

    @Test
    public void getTodayDeliveredMealsAmountSuccessRestaurantIdDoesNotExist() {
        //given
        Long restaurantId = -1L;
        int meals = 0;
        //when
        EntityExchangeResult<Integer> response = restTestClient
                .get().uri(this.url + "statistic/meals?rId=" + restaurantId).exchange().returnResult(Integer.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).isEqualTo(meals);
    }

    @Test
    public void getActiveOrdersAmountSuccess() {
        //given
        Long restaurantId = 1L;
        int orders = 0;
        //when
        EntityExchangeResult<Integer> response = restTestClient
                .get().uri(this.url + "statistic/active?rId=" + restaurantId).exchange().returnResult(Integer.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).isEqualTo(orders);
    }

    @Test
    public void getActiveOrdersAmountFromAllRestaurantsSuccess() {
        //given
        int orders = 1;
        //when
        EntityExchangeResult<Integer> response = restTestClient
                .get().uri(this.url + "statistic/active").exchange().returnResult(Integer.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).isEqualTo(orders);
    }

    @Test
    public void getActiveOrdersAmountSuccessRestaurantIdDoesNotExist() {
        //given
        Long restaurantId = -1L;
        int orders = 0;
        //when
        EntityExchangeResult<Integer> response = restTestClient
                .get().uri(this.url + "statistic/active?rId=" + restaurantId).exchange().returnResult(Integer.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).isEqualTo(orders);
    }

    @Test
    public void getOrderAmountFromHoursSuccess() {
        //given
        int hour = 12;
        Long restaurantId = 1L;
        int orders = 2;
        //when
        EntityExchangeResult<Chart> response = restTestClient
                .get().uri(this.url + "statistic/hours?rId=" + restaurantId).exchange().returnResult(Chart.class);
        System.out.println(response.getResponseBody());
        ChartData chartData = response.getResponseBody().getSeries().stream().filter(el -> el.getName().equals(hour + ":00"))
                .collect(Collectors.toList()).get(0);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody().getSeries()).hasSize(24);
        assertThat(chartData.getValue()).isEqualTo(orders);
    }

    @Test
    public void getOrderAmountFromHoursFromAllRestaurantsSuccess() {
        //given
        int hour = 12;
        int orders = 4;
        //when
        EntityExchangeResult<Chart> response = restTestClient
                .get().uri(this.url + "statistic/hours").exchange().returnResult(Chart.class);
        System.out.println(response.getResponseBody());
        ChartData chartData = response.getResponseBody().getSeries().stream().filter(el -> el.getName().equals(hour + ":00"))
                .collect(Collectors.toList()).get(0);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody().getSeries()).hasSize(24);
        assertThat(chartData.getValue()).isEqualTo(orders);
    }

    @Test
    public void getOrderAmountFromHoursSuccessRestaurantIdDoesNotExist() {
        //given
        Long restaurantId = -1L;
        //when
        EntityExchangeResult<Chart> response = restTestClient
                .get().uri(this.url + "statistic/hours?rId=" + restaurantId).exchange().returnResult(Chart.class);
        System.out.println(response.getResponseBody());
        List<ChartData> list = response.getResponseBody().getSeries().stream().filter(el -> el.getValue() > 0)
                .collect(Collectors.toList());
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(list).hasSize(0);
    }

    private OnlineOrderEntity getOnlineOrder(Long restaurantId, Instant from) {
        OnlineOrderEntity order = random(OnlineOrderEntity.class);
        order.setRestaurantId(restaurantId);
        order.setOrderDate(from);
        order.setPaid(true);
        order.setAddress(getAddress());
        order.setPrice(BigDecimal.valueOf(20));
        order.setMeals(null);
        return order;
    }

    private OnlineOrderMealEntity getOnlineMeal(Long orderId, Integer mealId, OnlineOrderEntity order) {
        return OnlineOrderMealEntity.builder()
                .id(new OrderMealId(orderId, mealId))
                .order(order)
                .mealName("Pomidorowa")
                .price(BigDecimal.valueOf(20))
                .quantity(1)
                .build();
    }

    private RestaurantOrderEntity getRestaurantOrder(Long restaurantId, Instant date) {
        RestaurantOrderEntity restaurantOrder = random(RestaurantOrderEntity.class);
        restaurantOrder.setRestaurantId(restaurantId);
        restaurantOrder.setPrice(BigDecimal.valueOf(20));
        restaurantOrder.setTableId(1L);
        restaurantOrder.setOrderDate(date);
        restaurantOrder.setDeliveryDate(clock.instant());
        restaurantOrder.setMeals(null);
        return restaurantOrder;
    }

    private RestaurantOrderMealEntity getRestaurantMeal(Long orderId, Integer mealId, RestaurantOrderEntity order) {
        return RestaurantOrderMealEntity.builder()
                .id(new OrderMealId(orderId, mealId))
                .order(order)
                .mealName("Pomidorowa")
                .price(BigDecimal.valueOf(20))
                .quantity(1)
                .build();
    }

    private AddressEntity getAddress() {
        AddressEntity addressEntity = random(AddressEntity.class);
        addressEntity.setOrder(null);
        addressEntity.setAddressId(null);
        return addressEntity;
    }

    private <T> T random(Class<T> type) {
        return Instancio.of(type)
                .withSetting(Keys.STRING_MIN_LENGTH, 3).withSetting(Keys.STRING_MAX_LENGTH, 3)
                .withSetting(Keys.COLLECTION_MIN_SIZE, 1).withSetting(Keys.COLLECTION_MAX_SIZE, 1)
                .ignore(fields().annotated(GeneratedValue.class))
                .withSeed(seed++)
                .create();
    }
}
