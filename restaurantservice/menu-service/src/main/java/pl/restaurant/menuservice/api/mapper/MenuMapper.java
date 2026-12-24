package pl.restaurant.menuservice.api.mapper;

import lombok.experimental.UtilityClass;
import pl.restaurant.menuservice.api.response.MealShortView;
import pl.restaurant.menuservice.api.response.MenuView;
import pl.restaurant.menuservice.data.entity.MenuEntity;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

@UtilityClass
public class MenuMapper {
    public MenuView mapDataToView(MenuEntity menu) {
        HashMap<Integer, List<MealShortView>> mealMap = new HashMap<>();
        menu.getMeals()
                .forEach(el -> {
                    mealMap.computeIfAbsent(el.getType().getTypeId(), k -> new ArrayList<>());
                    mealMap.get(el.getType().getTypeId()).add(new MealShortView(el.getMealId(), el.getName()));
                });
        return MenuView.builder()
                .id(menu.getMenuId())
                .season(menu.getSeason())
                .mealMap(mealMap)
                .build();
    }
}
