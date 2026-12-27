package pl.restaurant.supplyservice.business.exception;

public class ColumnNotFoundException extends RuntimeException {
    public ColumnNotFoundException() {
        super("errors.sort.columnNotFound");
    }
}
