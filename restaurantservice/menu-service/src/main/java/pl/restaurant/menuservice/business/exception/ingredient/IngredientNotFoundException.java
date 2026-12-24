package pl.restaurant.menuservice.business.exception.ingredient;

public class IngredientNotFoundException extends RuntimeException {
    private final int index;

    public IngredientNotFoundException(int index) {
        super("errors.ingredient.notFound");
        this.index = index;
    }

    public int getIndex() {
        return index;
    }
}
