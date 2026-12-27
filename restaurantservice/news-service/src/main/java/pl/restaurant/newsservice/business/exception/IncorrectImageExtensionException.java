package pl.restaurant.newsservice.business.exception;

public class IncorrectImageExtensionException extends RuntimeException {
    public IncorrectImageExtensionException() {
        super("errors.image.typeNotSupported");
    }
}
