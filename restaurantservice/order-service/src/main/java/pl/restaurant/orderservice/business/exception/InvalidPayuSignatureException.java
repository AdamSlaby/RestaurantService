package pl.restaurant.orderservice.business.exception;

public class InvalidPayuSignatureException extends RuntimeException {
    public InvalidPayuSignatureException() {
        super("Nieprawidłowy podpis powiadomienia PayU");
    }
}
