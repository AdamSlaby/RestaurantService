package pl.restaurant.orderservice.business.exception;

public class TableNotFoundException extends RuntimeException {
    public TableNotFoundException() {
        super("errors.table.notFound");
    }
}
