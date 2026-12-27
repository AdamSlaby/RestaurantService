package pl.restaurant.menuservice.business.exception.image;

public class IncorrectImageException extends RuntimeException {
    public IncorrectImageException() {
        super("errors.image.required");
    }
}
