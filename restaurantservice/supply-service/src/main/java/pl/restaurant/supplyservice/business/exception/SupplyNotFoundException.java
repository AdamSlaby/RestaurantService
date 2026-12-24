package pl.restaurant.supplyservice.business.exception;

public class SupplyNotFoundException extends RuntimeException {
    public SupplyNotFoundException() {
        super("errors.supply.notFound");
    }
}
