package pl.restaurant.restaurantservice.business.exception;

public class TableNotFoundException extends RuntimeException {
    public TableNotFoundException() {
        super("errors.table.notFound");
    }
}
