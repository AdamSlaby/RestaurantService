package pl.restaurant.mailservice.business.exception;

public class CannotSendMailException extends RuntimeException {
    public CannotSendMailException(Throwable cause) {
        super("Wystąpił błąd, wiadomość nie może zostać wysłana", cause);
    }
}
