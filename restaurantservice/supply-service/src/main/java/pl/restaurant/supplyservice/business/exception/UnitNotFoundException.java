package pl.restaurant.supplyservice.business.exception;

import lombok.Getter;

@Getter
public class UnitNotFoundException extends RuntimeException {
    private final String fieldName;

    public UnitNotFoundException(String fieldName) {
        super("errors.unit.notFound");
        this.fieldName = fieldName;
    }

    public UnitNotFoundException() {
        this("unitId");
    }
}
