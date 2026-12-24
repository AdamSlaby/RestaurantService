package pl.restaurant.menuservice.business.exception.meal;

public class CannotDeserializeIngredientsException extends RuntimeException {
    public CannotDeserializeIngredientsException() {
        super("errors.ingredient.listUnreadable");
    }
}
