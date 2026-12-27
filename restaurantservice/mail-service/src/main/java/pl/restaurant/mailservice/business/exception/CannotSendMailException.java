package pl.restaurant.mailservice.business.exception;

public class CannotSendMailException extends RuntimeException {
    public CannotSendMailException(Throwable cause) {
        super("errors.mail.notSent", cause);
    }
}
