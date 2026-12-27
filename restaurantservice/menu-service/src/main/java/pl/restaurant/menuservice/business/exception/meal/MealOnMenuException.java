package pl.restaurant.menuservice.business.exception.meal;

public class MealOnMenuException extends RuntimeException {
    public MealOnMenuException() {
        super("errors.dish.onMenu");
    }
}
