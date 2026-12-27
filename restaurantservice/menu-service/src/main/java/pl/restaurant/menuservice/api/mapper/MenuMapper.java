package pl.restaurant.menuservice.api.mapper;

import lombok.experimental.UtilityClass;
import pl.restaurant.menuservice.api.response.MealShortView;
import pl.restaurant.menuservice.api.response.MenuView;
import pl.restaurant.menuservice.data.entity.MenuEntity;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@UtilityClass
public class MenuMapper {
    public MenuView mapDataToView(MenuEntity menu) {
        Map<Integer, List<MealShortView>> mealMap = new HashMap<>();
        menu.getMeals().forEach(meal -> mealMap
                .computeIfAbsent(meal.getType().getTypeId(), typeId -> new ArrayList<>())
                .add(new MealShortView(meal.getMealId(), meal.getName())));
        return MenuView.builder()
                .id(menu.getMenuId())
                .season(menu.getSeason())
                .mealMap(mealMap)
                .build();
    }
}
