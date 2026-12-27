package pl.restaurant.orderservice.business.exception;

public class OrderBelowMinimumException extends InvalidOrderException {
    public OrderBelowMinimumException() {
        super("errors.order.belowMinimum");
    }
}
