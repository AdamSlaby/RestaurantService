package pl.restaurant.orderservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.orderservice.api.request.OrderFilters;
import pl.restaurant.orderservice.api.request.SortDirection;
import pl.restaurant.orderservice.api.request.SortEvent;
import pl.restaurant.orderservice.api.response.OrderShortInfo;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.business.service.order.OrderService;
import pl.restaurant.orderservice.data.entity.AddressEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;
import pl.restaurant.orderservice.data.entity.PaymentMethod;
import pl.restaurant.orderservice.data.entity.RestaurantOrderEntity;
import pl.restaurant.orderservice.data.repository.OnlineOrderRepo;
import pl.restaurant.orderservice.data.repository.RestaurantOrderRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class OrderListTest extends PostgresTest {
    private static final int ORDERS = 18;
    private static final Instant ORDER_DATE = Instant.parse("2026-12-18T12:00:00Z");

    @Autowired
    private OrderService orderService;

    @Autowired
    private OnlineOrderRepo onlineOrderRepo;

    @Autowired
    private RestaurantOrderRepo restaurantOrderRepo;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @AfterEach
    void clear() {
        onlineOrderRepo.deleteAll();
        restaurantOrderRepo.deleteAll();
    }

    @ParameterizedTest
    @EnumSource(names = {"ONLINE", "RESTAURANT"})
    void theNewestOrdersComeFirst(OrderType type) {
        List<Long> newestFirst = savedOrders(type).reversed();

        assertThat(idsOnBothPages(type, null)).isEqualTo(newestFirst);
    }

    @ParameterizedTest
    @EnumSource(names = {"ONLINE", "RESTAURANT"})
    void aSortTurnedOffGivesTheNewestOrdersFirst(OrderType type) {
        List<Long> newestFirst = savedOrders(type).reversed();

        assertThat(idsOnBothPages(type, new SortEvent("orderDate", SortDirection.EMPTY))).isEqualTo(newestFirst);
    }

    @ParameterizedTest
    @EnumSource(names = {"ONLINE", "RESTAURANT"})
    void ordersOfTheSameMomentComeNewestFirst(OrderType type) {
        List<Long> newestFirst = savedOrders(type).reversed();

        assertThat(idsOnBothPages(type, new SortEvent("orderDate", SortDirection.ASC))).isEqualTo(newestFirst);
    }

    private List<Long> idsOnBothPages(OrderType type, SortEvent sort) {
        return Stream.of(0, 1)
                .flatMap(page -> orderService.getOrderList(new OrderFilters(1L, null, type, null, null, sort, page))
                        .getOrders().stream())
                .map(OrderShortInfo::getId)
                .toList();
    }

    private List<Long> savedOrders(OrderType type) {
        return IntStream.range(0, ORDERS)
                .mapToObj(i -> type == OrderType.ONLINE ? savedOnlineOrder() : savedRestaurantOrder()).toList();
    }

    private Long savedRestaurantOrder() {
        return restaurantOrderRepo.save(RestaurantOrderEntity.builder().restaurantId(1L).tableId(1L)
                .orderDate(ORDER_DATE).price(BigDecimal.TEN).build()).getOrderId();
    }

    private Long savedOnlineOrder() {
        return onlineOrderRepo.save(OnlineOrderEntity.builder().restaurantId(1L).name("Anna").surname("Nowak")
                .email("anna@example.test").phoneNr("123456789").orderDate(ORDER_DATE).isPaid(true)
                .paymentMethod(PaymentMethod.PAYU).price(BigDecimal.TEN)
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3")
                        .postcode("30-001").build())
                .build()).getOrderId();
    }
}
