package pl.restaurant.orderservice.api.controller;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import pl.restaurant.orderservice.api.request.OnlineOrder;
import pl.restaurant.orderservice.api.request.OrderFilters;
import pl.restaurant.orderservice.api.request.RestaurantOrder;
import pl.restaurant.orderservice.api.response.ReservedOrder;
import pl.restaurant.orderservice.api.response.ActiveOrder;
import pl.restaurant.orderservice.api.response.OrderListView;
import pl.restaurant.orderservice.api.response.OrdersInfo;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.order.OrderService;
import pl.restaurant.orderservice.business.service.order.RestaurantOrderService;
import pl.restaurant.security.RestaurantAccess;

import jakarta.validation.Valid;
import java.util.List;

@RestController
@AllArgsConstructor
public class OrderController {
    private OnlineOrderService onlineOrderService;
    private RestaurantOrderService restaurantOrderService;
    private OrderService orderService;
    private RestaurantAccess restaurantAccess;

    @PostMapping("/list")
    public OrderListView getOrderList(@RequestBody @Valid OrderFilters filters) {
        restaurantAccess.check(filters.getRestaurantId());
        return orderService.getOrderList(filters);
    }

    @GetMapping("/info/{id}")
    public OrdersInfo getOrderInfo(@PathVariable("id") Long orderId, @RequestParam("type") OrderType type) {
        restaurantAccess.check(orderService.getRestaurantId(orderId, type));
        return orderService.getOrderInfo(orderId, type);
    }

    @GetMapping("/active")
    public List<ActiveOrder> getActiveOrders(@RequestParam(value = "rId", required = false) Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return orderService.getActiveOrders(restaurantId);
    }

    @GetMapping("/best")
    public List<Integer> getMostPopularMeals() {
        return orderService.getMostPopularMeals();
    }

    @PostMapping("/restaurant")
    public void addRestaurantOrder(@RequestBody @Valid RestaurantOrder order) {
        restaurantAccess.check(order.getRestaurantId());
        restaurantOrderService.addRestaurantOrder(order);
    }

    @PostMapping("/reserve")
    public ReservedOrder reserveOrder(@RequestBody @Valid OnlineOrder onlineOrder) {
        return onlineOrderService.reserveOrder(onlineOrder);
    }

    @PatchMapping("/restaurant/update/{id}")
    public void updateRestaurantOrder(@PathVariable("id") Long orderId, @RequestBody @Valid RestaurantOrder order) {
        restaurantAccess.check(orderService.getRestaurantId(orderId, OrderType.RESTAURANT));
        restaurantAccess.check(order.getRestaurantId());
        restaurantOrderService.updateOrder(orderId, order);
    }

    @PatchMapping("/restaurant/{id}")
    public void completeRestaurantOrder(@PathVariable("id") Long orderId) {
        restaurantAccess.check(orderService.getRestaurantId(orderId, OrderType.RESTAURANT));
        restaurantOrderService.completeOrder(orderId);
    }

    @PatchMapping("/online/{id}")
    public void completeOnlineOrder(@PathVariable("id") Long orderId) {
        restaurantAccess.check(orderService.getRestaurantId(orderId, OrderType.ONLINE));
        onlineOrderService.completeOrder(orderId);
    }
}
