package pl.restaurant.orderservice.api.mapper;

import lombok.experimental.UtilityClass;
import pl.restaurant.language.Language;
import pl.restaurant.orderservice.api.request.OnlineOrder;
import pl.restaurant.orderservice.api.request.Order;
import pl.restaurant.orderservice.api.response.*;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.data.entity.*;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.Set;
import java.util.stream.Collectors;


@UtilityClass
public class OnlineOrderMapper {

    public static OnlineOrderInfo mapDataToInfo(OnlineOrderEntity order, RestaurantShortInfo restaurant) {
        return OnlineOrderInfo.builder()
                .id(order.getOrderId())
                .restaurantInfo(restaurant)
                .name(order.getName())
                .surname(order.getSurname())
                .email(order.getEmail())
                .phoneNr(order.getPhoneNr())
                .address(AddressMapper.mapDataToObject(order.getAddress()))
                .floor(order.getFloor())
                .orderDate(order.getOrderDate())
                .isPaid(order.isPaid())
                .deliveryDate(order.getDeliveryDate())
                .paymentMethod(order.getPaymentMethod())
                .orders(order.getMeals().stream()
                        .map(OrderMapper::mapDataToObject)
                        .collect(Collectors.toList()))
                .price(order.getPrice())
                .build();
    }

    public static ActiveOrder mapDataToActive(OnlineOrderEntity order) {
        return ActiveOrder.builder()
                .id(order.getOrderId())
                .dishesInfo(order.getMeals().stream()
                        .map(el -> new DishShortInfo(el.getMealName(), el.getQuantity()))
                        .collect(Collectors.toList()))
                .orderType(OrderType.ONLINE)
                .orderDate(order.getOrderDate())
                .build();
    }

    public static OnlineOrderEntity mapObjectToData(OnlineOrder order, BigDecimal price, AddressEntity address,
                                                    Instant now, Duration paymentDeadline, Language language) {
        Instant timeToPaid = order.getPaymentMethod() == PaymentMethod.PAYPAL ||
                order.getPaymentMethod() == PaymentMethod.PAYU ? now.plus(paymentDeadline) : null;
        boolean isPaid = order.getPaymentMethod() != PaymentMethod.PAYPAL &&
                order.getPaymentMethod() != PaymentMethod.PAYU;
        return OnlineOrderEntity.builder()
                .restaurantId(order.getRestaurantId())
                .name(order.getName())
                .surname(order.getSurname())
                .email(order.getEmail())
                .phoneNr(order.getPhoneNr())
                .floor(order.getFloor())
                .orderDate(now)
                .timeToPaid(timeToPaid)
                .isPaid(isPaid)
                .deliveryDate(null)
                .paymentMethod(order.getPaymentMethod())
                .price(price)
                .address(address)
                .language(language)
                .build();
    }

    public static OnlineOrderMealEntity mapOrderToData(Order order, OnlineOrderEntity onlineOrder) {
        return OnlineOrderMealEntity.builder()
                .id(new OrderMealId(onlineOrder.getOrderId(), order.getDishId()))
                .order(onlineOrder)
                .mealName(order.getName())
                .price(order.getPrice())
                .quantity(order.getAmount())
                .build();
    }

    public static Order mapDataToOrder(OnlineOrderMealEntity order) {
        return Order.builder()
                .dishId(order.getId().getMealId())
                .name(order.getMealName())
                .amount(order.getQuantity())
                .price(order.getPrice())
                .build();
    }

    public static OrderEmailInfo mapDataToEmailInfo(OnlineOrderEntity order, RestaurantShortInfo restaurant) {
        return OrderEmailInfo.builder()
                .id(order.getOrderId())
                .language(order.getLanguage())
                .restaurantInfo(restaurant)
                .name(order.getName())
                .surname(order.getSurname())
                .email(order.getEmail())
                .phoneNr(order.getPhoneNr())
                .address(AddressMapper.mapDataToObject(order.getAddress()))
                .floor(order.getFloor())
                .paymentMethod(order.getPaymentMethod().name())
                .orders(order.getMeals().stream()
                        .map(OrderMapper::mapDataToObject)
                        .collect(Collectors.toList()))
                .price(order.getPrice())
                .build();
    }

    public static OrderEmailInfo mapDataToEmailInfo(OnlineOrderEntity order, Set<OnlineOrderMealEntity> meals,
                                                    RestaurantShortInfo restaurant) {
        return OrderEmailInfo.builder()
                .id(order.getOrderId())
                .language(order.getLanguage())
                .restaurantInfo(restaurant)
                .name(order.getName())
                .surname(order.getSurname())
                .email(order.getEmail())
                .phoneNr(order.getPhoneNr())
                .address(AddressMapper.mapDataToObject(order.getAddress()))
                .floor(order.getFloor())
                .paymentMethod(order.getPaymentMethod().name())
                .orders(meals.stream()
                        .map(OrderMapper::mapDataToObject)
                        .collect(Collectors.toList()))
                .price(order.getPrice())
                .build();
    }
}
