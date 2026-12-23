package pl.restaurant.orderservice.business.exception;

public class PayuErrorException extends RuntimeException {
    public PayuErrorException(String message) {
        super(message);
    }
}
