package pl.restaurant.menuservice.api.mapper;

import lombok.experimental.UtilityClass;
import pl.restaurant.menuservice.api.request.Meal;
import pl.restaurant.menuservice.api.response.*;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.MealIngredientEntity;
import pl.restaurant.menuservice.data.entity.TypeEntity;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@UtilityClass
public class MealMapper {
    public static MealInfo mapDataToInfo(MealEntity mealEntity, List<MealIngredientEntity> ingredients,
                                         String imageUrl, Map<String, String> unitNames) {
        return MealInfo.builder()
                .id(mealEntity.getMealId())
                .name(mealEntity.getName())
                .typeId(mealEntity.getType().getTypeId())
                .price(mealEntity.getPrice())
                .imageUrl(imageUrl)
                .ingredients(ingredients.stream()
                        .map(ingredient -> MealIngredientMapper.mapDataToView(ingredient, unitNames))
                        .collect(Collectors.toList()))
                .build();
    }

    public static MealEntity mapObjectToData(Meal meal, TypeEntity type, String imageKey) {
        return MealEntity.builder()
                .name(meal.getName())
                .price(meal.getPrice())
                .imageKey(imageKey)
                .isBest(false)
                .type(type)
                .build();
    }

    public static MealShortView mapDataToView(MealEntity meal) {
        return new MealShortView(meal.getMealId(), meal.getName());
    }

    public static Dish mapDataToDish(MealEntity meal) {
        return Dish.builder()
                .id(meal.getMealId())
                .name(meal.getName())
                .typeId(meal.getType().getTypeId())
                .ingredients(getIngredientsString(meal))
                .price(meal.getPrice())
                .isBest(meal.isBest())
                .build();
    }

    public static DishOrderView mapDataToOrderView(MealEntity meal, String imageUrl) {
        return DishOrderView.builder()
                .id(meal.getMealId())
                .imageUrl(imageUrl)
                .name(meal.getName())
                .typeId(meal.getType().getTypeId())
                .ingredients(getIngredientsString(meal))
                .amount(1)
                .price(meal.getPrice())
                .build();
    }

    private static String getIngredientsString(MealEntity meal) {
        StringBuilder builder = new StringBuilder();
        meal.getIngredients().forEach(el ->
                builder.append(el.getIngredient().getName()).append(", "));
        if (meal.getIngredients().size() > 1) {
            builder.deleteCharAt(builder.length() - 1);
        }
        return builder.toString();
    }

    public static DishListView mapDataToListView(MealEntity meal) {
        return DishListView.builder()
                .id(meal.getMealId())
                .name(meal.getName())
                .price(meal.getPrice())
                .build();
    }
}
