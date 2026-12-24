package pl.restaurant.supplyservice.business.exception;

import lombok.Getter;

@Getter
public class SupplyErrorException extends RuntimeException {
    private final String fieldName;

    public SupplyErrorException(String fieldName, String message) {
        super(message);
        this.fieldName = fieldName;
    }
}
