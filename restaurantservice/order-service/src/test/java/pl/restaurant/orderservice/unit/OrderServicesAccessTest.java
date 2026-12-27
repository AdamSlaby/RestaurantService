package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.function.Executable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.context.ApplicationContext;
import org.springframework.security.access.AccessDeniedException;
import pl.restaurant.language.Language;
import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.api.request.OrderFilters;
import pl.restaurant.orderservice.api.request.RestaurantOrder;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.business.service.MessagingPolicy;
import pl.restaurant.orderservice.business.service.client.MenuServiceClient;
import pl.restaurant.orderservice.business.service.client.RestaurantServiceClient;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakClient;
import pl.restaurant.orderservice.business.service.order.OnlineOrderServiceImpl;
import pl.restaurant.orderservice.business.service.order.OrderServiceImpl;
import pl.restaurant.orderservice.business.service.order.RestaurantOrderServiceImpl;
import pl.restaurant.orderservice.business.service.payment.PaymentTermsPolicy;
import pl.restaurant.orderservice.business.service.statistic.StatisticServiceImpl;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;
import pl.restaurant.orderservice.data.entity.RestaurantOrderEntity;
import pl.restaurant.orderservice.data.repository.AddressRepo;
import pl.restaurant.orderservice.data.repository.OnlineOrderMealRepo;
import pl.restaurant.orderservice.data.repository.OnlineOrderRepo;
import pl.restaurant.orderservice.data.repository.RestaurantOrderMealRepo;
import pl.restaurant.orderservice.data.repository.RestaurantOrderRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.BusinessTime;

import java.time.Instant;
import java.util.Optional;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Named.named;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OrderServicesAccessTest {
    private static final Long OWN = 3L;
    private static final Long OTHER = 4L;
    private static final RestaurantAccess ACCESS = mock(RestaurantAccess.class);
    private static final OnlineOrderRepo ONLINE = mock(OnlineOrderRepo.class);
    private static final RestaurantOrderRepo RESTAURANT = mock(RestaurantOrderRepo.class);
    private static final MenuServiceClient MENU = mock(MenuServiceClient.class);
    private static final BusinessTime TIME = mock(BusinessTime.class);
    private static final OnlineOrderServiceImpl ONLINE_ORDERS = new OnlineOrderServiceImpl(ONLINE, mock(AddressRepo.class),
            mock(OnlineOrderMealRepo.class), MENU, mock(RestaurantServiceClient.class), mock(RabbitTemplate.class),
            mock(ApplicationContext.class), mock(KeycloakClient.class), mock(MessagingPolicy.class),
            mock(PaymentTermsPolicy.class), TIME, ACCESS, () -> Language.PL);
    private static final RestaurantOrderServiceImpl RESTAURANT_ORDERS = new RestaurantOrderServiceImpl(RESTAURANT,
            mock(RestaurantOrderMealRepo.class), MENU, mock(RestaurantServiceClient.class),
            mock(ApplicationContext.class), mock(KeycloakClient.class), TIME, ACCESS);
    private static final OrderServiceImpl ORDERS = new OrderServiceImpl(ONLINE_ORDERS, RESTAURANT_ORDERS, TIME, ACCESS);
    private static final StatisticServiceImpl STATISTICS = new StatisticServiceImpl(ORDERS, TIME, ACCESS);

    @BeforeEach
    void theCallerMaySeeOnlyTheirOwnRestaurant() {
        doThrow(new AccessDeniedException("other")).when(ACCESS).check(OTHER);
        doThrow(new AccessDeniedException("all")).when(ACCESS).check(null);
        Optional<OnlineOrderEntity> online = Optional.of(OnlineOrderEntity.builder().restaurantId(OTHER).build());
        Optional<RestaurantOrderEntity> restaurant = Optional.of(RestaurantOrderEntity.builder().restaurantId(OTHER).build());
        when(ONLINE.findById(1L)).thenReturn(online);
        when(ONLINE.getByOrderId(1L)).thenReturn(online);
        when(RESTAURANT.findById(1L)).thenReturn(restaurant);
        when(RESTAURANT.getByOrderId(1L)).thenReturn(restaurant);
        when(RESTAURANT.getByOrderId(2L)).thenReturn(Optional.of(RestaurantOrderEntity.builder().restaurantId(OWN).build()));
    }

    static Stream<Arguments> callsForAnotherRestaurant() {
        return Stream.of(
                refused("the list of another restaurant", () -> ORDERS.getOrderList(filtersOf(OTHER))),
                refused("the list of all restaurants", () -> ORDERS.getOrderList(filtersOf(null))),
                refused("an online order", () -> ORDERS.getOrderInfo(1L, OrderType.ONLINE)),
                refused("a restaurant order", () -> ORDERS.getOrderInfo(1L, OrderType.RESTAURANT)),
                refused("the active orders", () -> ORDERS.getActiveOrders(OTHER)),
                refused("the active orders of all", () -> ORDERS.getActiveOrders(null)),
                refused("a new order", () -> RESTAURANT_ORDERS.addRestaurantOrder(orderOf(OTHER))),
                refused("a change of another restaurant's order", () -> RESTAURANT_ORDERS.updateOrder(1L, orderOf(OWN))),
                refused("a change that names another restaurant", () -> RESTAURANT_ORDERS.updateOrder(2L, orderOf(OTHER))),
                refused("the completion of a restaurant order", () -> RESTAURANT_ORDERS.completeOrder(1L)),
                refused("the completion of an online order", () -> ONLINE_ORDERS.completeOrder(1L)),
                refused("today's income", () -> STATISTICS.getTodayIncome(OTHER)),
                refused("today's income of all", () -> STATISTICS.getTodayIncome(null)),
                refused("today's delivered orders", () -> STATISTICS.getTodayDeliveredOrders(OTHER)),
                refused("today's delivered meals", () -> STATISTICS.getTodayDeliveredMealsAmount(OTHER)),
                refused("the number of active orders", () -> STATISTICS.getActiveOrdersAmount(OTHER)),
                refused("the orders by hour", () -> STATISTICS.getOrderAmountFromHours(OTHER, Instant.EPOCH, Instant.EPOCH, OrderType.ALL)),
                refused("a chart", () -> STATISTICS.getStatistics(chartOf(OTHER)))
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("callsForAnotherRestaurant")
    void aCallForAnotherRestaurantIsRefusedBeforeAnythingIsDone(Executable call) {
        assertThrows(AccessDeniedException.class, call);

        verify(ONLINE, never()).save(any());
        verify(RESTAURANT, never()).save(any());
        verify(MENU, never()).validateOrders(any(), any(), any());
    }

    private static Arguments refused(String name, Executable call) {
        return Arguments.of(named(name, call));
    }

    private static OrderFilters filtersOf(Long restaurantId) {
        OrderFilters orderFilters = new OrderFilters();
        orderFilters.setRestaurantId(restaurantId);
        return orderFilters;
    }

    private static GenerateChartOptions chartOf(Long restaurantId) {
        GenerateChartOptions options = new GenerateChartOptions();
        options.setPlaceId(restaurantId);
        return options;
    }

    private static RestaurantOrder orderOf(Long restaurantId) {
        RestaurantOrder restaurantOrder = new RestaurantOrder();
        restaurantOrder.setRestaurantId(restaurantId);
        return restaurantOrder;
    }
}
