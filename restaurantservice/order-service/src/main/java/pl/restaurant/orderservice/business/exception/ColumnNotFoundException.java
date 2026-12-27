package pl.restaurant.orderservice.business.exception;

public class ColumnNotFoundException extends RuntimeException {
    public ColumnNotFoundException() {
        super("errors.sort.columnNotFound");
    }
}
