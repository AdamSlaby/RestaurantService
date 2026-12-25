package pl.restaurant.menuservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.menuservice.api.mapper.MealMapper;
import pl.restaurant.menuservice.data.entity.IngredientEntity;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.MealIngredientEntity;
import pl.restaurant.menuservice.data.entity.TypeEntity;

import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class MealMapperTest {
    @Test
    void aDishNamesItsIngredientsInThePolishAlphabetsOrder() {
        assertThat(MealMapper.mapDataToDish(meal("Woda", "Śmietana", "Sól", "Ćwikła")).getIngredients())
                .isEqualTo("Ćwikła, Sól, Śmietana, Woda");
    }

    @Test
    void aSingleIngredientHasNoCommaAfterIt() {
        assertThat(MealMapper.mapDataToOrderView(meal("Ryż"), "").getIngredients()).isEqualTo("Ryż");
    }

    private static MealEntity meal(String... ingredients) {
        Set<MealIngredientEntity> rows = Stream.of(ingredients)
                .map(name -> MealIngredientEntity.builder().ingredient(new IngredientEntity(name)).build())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        return MealEntity.builder().mealId(1).name("Danie").type(new TypeEntity()).ingredients(rows).build();
    }
}
