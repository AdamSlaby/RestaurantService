package pl.restaurant.supplyservice.business.exception;

public class IngredientNotFoundException extends RuntimeException {
    public IngredientNotFoundException() {
        super("errors.ingredient.notFound");
    }
}
