package pl.restaurant.supplyservice.business.exception;

import lombok.Getter;

@Getter
public class UnitMismatchException extends RuntimeException {
    private final String fieldName;

    public UnitMismatchException(String fieldName) {
        super("errors.unit.mismatch");
        this.fieldName = fieldName;
    }
}
