package pl.restaurant.orderservice.business.exception;

public class OrderNotFoundException extends RuntimeException {
    public OrderNotFoundException() {
        super("errors.order.notFound");
    }
}
