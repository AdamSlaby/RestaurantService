package pl.restaurant.supplyservice.business.exception;

public class InvoiceNotFoundException extends RuntimeException {
    public InvoiceNotFoundException() {
        super("errors.invoice.notFound");
    }
}
