package pl.restaurant.menuservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.menuservice.business.exception.IncorrectDataAdvice;
import pl.restaurant.menuservice.business.exception.UnitNotFoundException;
import pl.restaurant.menuservice.business.exception.ingredient.IngredientNotFoundException;
import pl.restaurant.menuservice.business.exception.meal.CannotDeserializeIngredientsException;

import static java.util.Map.entry;
import static org.assertj.core.api.Assertions.assertThat;

class IngredientErrorKeysTest {
    private final IncorrectDataAdvice advice = new IncorrectDataAdvice();

    @Test
    void anUnknownIngredientIsNamedByItsPathInTheRequest() {
        assertThat(advice.ingredientNotFoundHandler(new IngredientNotFoundException(2)))
                .containsOnly(entry("ingredients[2].name", "Składnik o podanym identyfikatorze nie istnieje"));
    }

    @Test
    void anUnknownUnitIsNamedByItsPathInTheRequest() {
        assertThat(advice.unitNotFoundHandler(new UnitNotFoundException(1)))
                .containsOnly(entry("ingredients[1].unitId", "Jednostka o podanym identyfikatorze nie istnieje"));
    }

    @Test
    void anUnreadableListIsNamedAsAWhole() {
        assertThat(advice.cannotDeserializeIngredientsHandler(new CannotDeserializeIngredientsException()))
                .containsOnlyKeys("ingredients");
    }
}
