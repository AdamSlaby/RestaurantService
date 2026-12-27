package pl.restaurant.supplyservice.business.exception;

import lombok.Getter;

@Getter
public class InvalidNipException extends RuntimeException {
    private final String fieldName;

    public InvalidNipException(String fieldName) {
        super("errors.invoice.nipInvalid");
        this.fieldName = fieldName;
    }
}
