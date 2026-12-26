package pl.restaurant.menuservice.business.exception.type;

public class TypeOrderOutdatedException extends RuntimeException {
    public TypeOrderOutdatedException() {
        super("errors.dishType.orderOutdated");
    }
}
