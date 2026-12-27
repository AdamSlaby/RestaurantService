package pl.restaurant.newsservice.business.exception;

public class InvalidImageSizeException extends RuntimeException {
    public InvalidImageSizeException() {
        super("errors.image.tooLarge");
    }
}
