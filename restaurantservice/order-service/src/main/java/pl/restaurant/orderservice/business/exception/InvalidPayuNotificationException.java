package pl.restaurant.orderservice.business.exception;

public class InvalidPayuNotificationException extends RuntimeException {
    public InvalidPayuNotificationException(String message) {
        super(message);
    }
}
