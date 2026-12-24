package pl.restaurant.menuservice.business.exception.image;

public class IncorrectImageExtensionException extends RuntimeException {
    public IncorrectImageExtensionException() {
        super("errors.image.typeNotSupported");
    }
}
