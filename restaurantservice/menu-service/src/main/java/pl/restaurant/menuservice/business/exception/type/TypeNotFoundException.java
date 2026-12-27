package pl.restaurant.menuservice.business.exception.type;

public class TypeNotFoundException extends RuntimeException {
    public TypeNotFoundException() {
        super("errors.dishType.notFound");
    }
}
