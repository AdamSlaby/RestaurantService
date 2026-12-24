package pl.restaurant.orderservice.business.exception;

import lombok.Getter;

import java.util.Map;

@Getter
public class SupplyErrorException extends RuntimeException {
    private final Map<String, String> errors;

    public SupplyErrorException(Map<String, String> errors) {
        super(String.join(", ", errors.values()));
        this.errors = Map.copyOf(errors);
    }
}
