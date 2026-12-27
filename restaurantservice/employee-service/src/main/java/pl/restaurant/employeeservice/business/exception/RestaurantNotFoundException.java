package pl.restaurant.employeeservice.business.exception;

public class RestaurantNotFoundException extends RuntimeException {
    public RestaurantNotFoundException() {
        super("errors.restaurant.notFound");
    }
}
