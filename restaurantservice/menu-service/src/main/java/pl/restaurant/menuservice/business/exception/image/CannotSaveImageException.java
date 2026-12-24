package pl.restaurant.menuservice.business.exception.image;

public class CannotSaveImageException extends RuntimeException {
    public CannotSaveImageException() {
        super("errors.image.notSaved");
    }
}
