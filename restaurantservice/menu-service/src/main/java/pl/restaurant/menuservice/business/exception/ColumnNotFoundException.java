package pl.restaurant.menuservice.business.exception;

public class ColumnNotFoundException extends RuntimeException {
    public ColumnNotFoundException() {
        super("errors.sort.columnNotFound");
    }
}
