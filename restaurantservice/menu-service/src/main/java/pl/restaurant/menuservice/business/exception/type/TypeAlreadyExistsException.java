package pl.restaurant.menuservice.business.exception.type;

public class TypeAlreadyExistsException extends RuntimeException {
    public TypeAlreadyExistsException() {
        super("errors.dishType.nameTaken");
    }
}
