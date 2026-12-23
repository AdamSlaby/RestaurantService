package pl.restaurant.menuservice.business.exception.meal;

public class MealOnMenuException extends RuntimeException {
    public MealOnMenuException() {
        super("Posiłek znajduje się w menu, najpierw usuń go z menu");
    }
}
