package pl.restaurant.newsservice.business.exception;

public class CannotSaveImageException extends RuntimeException {
    public CannotSaveImageException() {
        super("errors.image.notSaved");
    }
}
