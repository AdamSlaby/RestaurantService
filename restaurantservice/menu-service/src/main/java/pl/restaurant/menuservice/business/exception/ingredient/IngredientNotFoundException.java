package pl.restaurant.menuservice.business.exception.ingredient;

public class IngredientNotFoundException extends RuntimeException {
    private final int index;

    public IngredientNotFoundException(int index) {
        super("Składnik o podanym identyfikatorze nie istnieje");
        this.index = index;
    }

    public int getIndex() {
        return index;
    }
}
