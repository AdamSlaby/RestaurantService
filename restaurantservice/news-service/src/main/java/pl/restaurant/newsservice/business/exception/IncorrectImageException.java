package pl.restaurant.newsservice.business.exception;

public class IncorrectImageException extends RuntimeException {
    public IncorrectImageException() {
        super("errors.image.required");
    }
}
