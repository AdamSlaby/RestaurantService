package pl.restaurant.orderservice.business.exception;

public class KeycloakErrorException extends RuntimeException {
    public KeycloakErrorException(String message) {
        super(message);
    }
}
