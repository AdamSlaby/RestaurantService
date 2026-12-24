package pl.restaurant.orderservice.business.exception;

public class CannotUpdateOrderException extends RuntimeException {
    public CannotUpdateOrderException() {
        super("errors.order.alreadyDelivered");
    }
}
