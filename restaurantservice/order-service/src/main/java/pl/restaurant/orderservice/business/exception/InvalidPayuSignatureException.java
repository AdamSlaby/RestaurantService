package pl.restaurant.orderservice.business.exception;

public class InvalidPayuSignatureException extends RuntimeException {
    public InvalidPayuSignatureException() {
        super("Invalid signature of the PayU notification");
    }
}
