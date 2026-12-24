package pl.restaurant.orderservice.api.response;

public record ReservedOrder(Long orderId, String secret) {
}
