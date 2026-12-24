package pl.restaurant.orderservice.business.exception;

public class CannotCompleteOrderException extends RuntimeException {
    public CannotCompleteOrderException() {
        super("errors.order.notPaid");
    }
}
