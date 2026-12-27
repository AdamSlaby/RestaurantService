package pl.restaurant.orderservice.business.exception;

public class RestaurantNotFoundException extends RuntimeException {
    public RestaurantNotFoundException() {
        super("errors.restaurant.notFound");
    }
}
