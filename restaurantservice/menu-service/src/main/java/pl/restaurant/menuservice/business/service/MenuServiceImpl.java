package pl.restaurant.menuservice.business.service;

import lombok.AllArgsConstructor;
import org.apache.commons.lang3.math.NumberUtils;
import org.springframework.stereotype.Service;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.menuservice.api.mapper.MealMapper;
import pl.restaurant.menuservice.api.mapper.MenuMapper;
import pl.restaurant.menuservice.api.request.MealMenu;
import pl.restaurant.menuservice.api.response.*;
import pl.restaurant.menuservice.business.exception.meal.MealAlreadyAddedToMenuException;
import pl.restaurant.menuservice.business.exception.meal.MealNotFoundException;
import pl.restaurant.menuservice.business.exception.menu.MenuNotFoundException;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.MenuEntity;
import pl.restaurant.menuservice.data.entity.Season;
import pl.restaurant.menuservice.data.repository.MealRepo;
import pl.restaurant.menuservice.data.repository.MenuRepo;
import pl.restaurant.time.BusinessTime;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class MenuServiceImpl implements MenuService {
    private static final Season[] SEASONS = {
            Season.WINTER, Season.WINTER, Season.SPRING, Season.SPRING, Season.SPRING, Season.SUMMER,
            Season.SUMMER, Season.SUMMER, Season.AUTUMN, Season.AUTUMN, Season.AUTUMN, Season.WINTER
    };
    private MenuRepo menuRepo;
    private MealRepo mealRepo;
    private FileStoragePolicy fileStoragePolicy;
    private BusinessTime businessTime;

    @Override
    public List<Dish> getDishesFromMenu() {
        Season season = getCurrentSeason();
        MenuEntity menu = menuRepo.getBySeason(season)
                .orElseThrow(MenuNotFoundException::new);
        return menu.getMeals().stream()
                .map(MealMapper::mapDataToDish)
                .collect(Collectors.toList());
    }

    @Override
    public List<DishListView> getAllDishesFromMenu() {
        Season season = getCurrentSeason();
        MenuEntity menu = menuRepo.getBySeason(season)
                .orElseThrow(MenuNotFoundException::new);
        return menu.getMeals().stream()
                .map(MealMapper::mapDataToListView)
                .collect(Collectors.toList());
    }

    @Override
    public List<DishOrderView> getDishOrderViewsFromMenu() {
        Season season = getCurrentSeason();
        MenuEntity menu = menuRepo.getBySeason(season)
                .orElseThrow(MenuNotFoundException::new);
        return menu.getMeals().stream()
                .map(meal -> MealMapper.mapDataToOrderView(meal, fileStoragePolicy.publicUrl(meal.getImageKey())))
                .collect(Collectors.toList());
    }
    @Override
    public List<MenuView> getAllMenus() {
        List<MenuEntity> menus = menuRepo.findAllBy();
        return menus.stream()
                .map(MenuMapper::mapDataToView)
                .collect(Collectors.toList());
    }

    @Override
    public MealShortView addMealToMenu(MealMenu menuMeal) {
        MenuEntity menu = menuRepo.getByMenuId(menuMeal.getMenuId())
                .orElseThrow(MenuNotFoundException::new);
        MealEntity meal;
        if (NumberUtils.isParsable(menuMeal.getMeal())) {
            int mealId = Integer.parseInt(menuMeal.getMeal());
            meal = mealRepo.findById(mealId)
                    .orElseThrow(MealNotFoundException::new);
        } else
            meal = mealRepo.findByName(menuMeal.getMeal())
                    .orElseThrow(MealNotFoundException::new);
        if (menu.getMeals().contains(meal))
            throw new MealAlreadyAddedToMenuException();
        menu.getMeals().add(meal);
        menuRepo.save(menu);
        return MealMapper.mapDataToView(meal);
    }

    @Override
    public void removeMealFromMenu(Integer menuId, Integer mealId) {
        MenuEntity menu = menuRepo.getByMenuId(menuId)
                .orElseThrow(MenuNotFoundException::new);
        MealEntity meal = mealRepo.findById(mealId)
                .orElseThrow(MealNotFoundException::new);
        menu.getMeals().remove(meal);
        menuRepo.save(menu);
    }

    public Season getCurrentSeason() {
        return SEASONS[businessTime.today().getMonthValue() - 1];
    }

    @Override
    public Set<Integer> getTypeIdsOnMenu() {
        return menuRepo.findTypeIdsBySeason(getCurrentSeason());
    }
}
