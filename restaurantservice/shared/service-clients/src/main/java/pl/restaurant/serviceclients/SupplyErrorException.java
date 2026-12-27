package pl.restaurant.serviceclients;

import java.util.Map;

public class SupplyErrorException extends RuntimeException {
    private final Map<String, String> errors;

    public SupplyErrorException(Map<String, String> errors) {
        super(String.join(", ", errors.values()));
        this.errors = Map.copyOf(errors);
    }

    public Map<String, String> getErrors() {
        return errors;
    }
}
