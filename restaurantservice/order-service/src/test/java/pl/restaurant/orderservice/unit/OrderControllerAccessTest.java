package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.function.Executable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.security.access.AccessDeniedException;
import pl.restaurant.orderservice.api.controller.OrderController;
import pl.restaurant.orderservice.api.request.OrderFilters;
import pl.restaurant.orderservice.api.request.RestaurantOrder;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.order.OrderService;
import pl.restaurant.orderservice.business.service.order.RestaurantOrderService;
import pl.restaurant.security.RestaurantAccess;

import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Named.named;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class OrderControllerAccessTest {
    private static final Long OWN = 3L;
    private static final Long OTHER = 4L;
    private static final RestaurantAccess ACCESS = mock(RestaurantAccess.class);
    private static final OrderService ORDERS = mock(OrderService.class);
    private static final OrderController CONTROLLER = new OrderController(mock(OnlineOrderService.class),
            mock(RestaurantOrderService.class), ORDERS, ACCESS);

    @BeforeEach
    void theCallerMaySeeOnlyTheirOwnRestaurant() {
        doThrow(new AccessDeniedException("other")).when(ACCESS).check(OTHER);
        doThrow(new AccessDeniedException("all")).when(ACCESS).check(null);
        for (OrderType type : new OrderType[]{OrderType.ONLINE, OrderType.RESTAURANT}) {
            when(ORDERS.getRestaurantId(1L, type)).thenReturn(OTHER);
            when(ORDERS.getRestaurantId(2L, type)).thenReturn(OWN);
        }
    }

    static Stream<Arguments> callsForAnotherRestaurant() {
        return Stream.of(
                refused("the list of another restaurant", () -> CONTROLLER.getOrderList(filtersOf(OTHER))),
                refused("the list of all restaurants", () -> CONTROLLER.getOrderList(filtersOf(null))),
                refused("an online order", () -> CONTROLLER.getOrderInfo(1L, OrderType.ONLINE)),
                refused("a restaurant order", () -> CONTROLLER.getOrderInfo(1L, OrderType.RESTAURANT)),
                refused("the active orders", () -> CONTROLLER.getActiveOrders(OTHER)),
                refused("the active orders of all", () -> CONTROLLER.getActiveOrders(null)),
                refused("a new order", () -> CONTROLLER.addRestaurantOrder(orderOf(OTHER))),
                refused("a change of another restaurant's order", () -> CONTROLLER.updateRestaurantOrder(1L, orderOf(OWN))),
                refused("a change that names another restaurant", () -> CONTROLLER.updateRestaurantOrder(2L, orderOf(OTHER))),
                refused("the completion of a restaurant order", () -> CONTROLLER.completeRestaurantOrder(1L)),
                refused("the completion of an online order", () -> CONTROLLER.completeOnlineOrder(1L))
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("callsForAnotherRestaurant")
    void aCallForAnotherRestaurantIsRefusedBeforeAnythingIsDone(Executable call) {
        assertThrows(AccessDeniedException.class, call);
    }

    private static Arguments refused(String name, Executable call) {
        return Arguments.of(named(name, call));
    }

    private static OrderFilters filtersOf(Long restaurantId) {
        OrderFilters orderFilters = new OrderFilters();
        orderFilters.setRestaurantId(restaurantId);
        return orderFilters;
    }

    private static RestaurantOrder orderOf(Long restaurantId) {
        RestaurantOrder restaurantOrder = new RestaurantOrder();
        restaurantOrder.setRestaurantId(restaurantId);
        return restaurantOrder;
    }
}
