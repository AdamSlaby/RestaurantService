package pl.restaurant.menuservice.integration;

import org.instancio.Instancio;
import org.instancio.settings.Keys;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.dictionary.Language;
import pl.restaurant.menuservice.api.request.MealMenu;
import pl.restaurant.menuservice.api.response.Dish;
import pl.restaurant.menuservice.api.response.DishOrderView;
import pl.restaurant.menuservice.api.response.MealShortView;
import pl.restaurant.menuservice.api.response.MenuView;
import pl.restaurant.menuservice.business.exception.meal.MealAlreadyAddedToMenuException;
import pl.restaurant.menuservice.business.exception.meal.MealNotFoundException;
import pl.restaurant.menuservice.business.exception.menu.MenuNotFoundException;
import pl.restaurant.menuservice.business.service.MenuService;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.MenuEntity;
import pl.restaurant.menuservice.data.entity.Season;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.repository.MealRepo;
import pl.restaurant.menuservice.data.repository.MenuRepo;
import pl.restaurant.menuservice.data.repository.TypeRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
public class MenuServiceTest extends PostgresTest {
    private long seed;
    @Autowired
    private MenuService menuService;

    @Autowired
    private MenuRepo menuRepo;

    @Autowired
    private MealRepo mealRepo;

    @Autowired
    private TypeRepo typeRepo;

    private Integer mealId;

    @BeforeEach
    public void fillDatabase() {
        MealEntity meal = getMeal("Pomidorowa", "Zupy");
        MealEntity meal2 = getMeal("Ogórkowa", "Zupy");
        MealEntity meal3 = getMeal("Barszcz biały", "Zupy");
        MealEntity meal4 = getMeal("Rosół", "Zupy");
        this.mealId = mealRepo.save(getMeal("Filet z kurczaka", "Dania główne")).getMealId();
        menuRepo.save(getMenu(Season.WINTER, List.of(meal)));
        menuRepo.save(getMenu(Season.SPRING, List.of(meal2)));
        menuRepo.save(getMenu(Season.SUMMER, List.of(meal3)));
        menuRepo.save(getMenu(Season.AUTUMN, List.of(meal4)));
    }

    @AfterEach
    public void clear() {
        menuRepo.deleteAll();
        mealRepo.deleteAll();
    }

    @Test
    public void getDishFromMenuSuccess() {
        //given
        //when
        List<Dish> dishes = menuService.getDishesFromMenu();
        MealEntity meal = new ArrayList<>(menuRepo.getBySeason(menuService.getCurrentSeason()).get().getMeals()).get(0);
        //then
        assertThat(dishes).hasSize(1);
        assertThat(meal.getName()).isEqualTo(dishes.get(0).getName());
    }

    @Test
    public void dishOrderViewsCarryThePublicImageUrl() {
        //given
        //when
        List<DishOrderView> dishes = menuService.getDishOrderViewsFromMenu();
        MealEntity meal = new ArrayList<>(menuRepo.getBySeason(menuService.getCurrentSeason()).get().getMeals()).get(0);
        //then
        assertThat(dishes).hasSize(1);
        assertThat(dishes.get(0).getImageUrl()).isEqualTo("http://localhost:9000/menu/image/" + meal.getImageKey());
    }

    @Test
    public void getAllMenusSuccess() {
        //given
        //when
        List<MenuView> menus = menuService.getAllMenus();
        //then
        assertThat(menus).hasSize(4);
        assertThat(menus.get(0).getMealMap()).hasSize(1);
        assertThat(menus.get(1).getMealMap()).hasSize(1);
        assertThat(menus.get(2).getMealMap()).hasSize(1);
        assertThat(menus.get(3).getMealMap()).hasSize(1);
    }

    @Test
    public void addMealToMenuByMealNameSuccess() {
        //given
        Season season = Season.SUMMER;
        String mealName = "Filet z kurczaka";
        Integer menuId = menuRepo.getBySeason(season).get().getMenuId();
        MealMenu mealMenu = new MealMenu(mealName, menuId);
        //when
        MealShortView mealShortView = menuService.addMealToMenu(mealMenu);
        Set<String> mealsInMenu = menuRepo.getBySeason(season).get().getMeals().stream()
                .map(MealEntity::getName)
                .collect(Collectors.toSet());
        //then
        assertNotNull(mealShortView);
        assertThat(mealShortView.getName()).isEqualTo(mealName);
        assertTrue(mealsInMenu.contains(mealName));
    }

    @Test
    public void addMealToMenuByMealIdSuccess() {
        //given
        Season season = Season.SUMMER;
        String mealName = "Filet z kurczaka";
        Integer mealId = mealRepo.findByName(mealName).get().getMealId();
        Integer menuId = menuRepo.getBySeason(season).get().getMenuId();
        MealMenu mealMenu = new MealMenu(String.valueOf(mealId), menuId);
        //when
        MealShortView mealShortView = menuService.addMealToMenu(mealMenu);
        Set<String> mealsInMenu = menuRepo.getBySeason(season).get().getMeals().stream()
                .map(MealEntity::getName)
                .collect(Collectors.toSet());
        //then
        assertNotNull(mealShortView);
        assertThat(mealShortView.getName()).isEqualTo(mealName);
        assertTrue(mealsInMenu.contains(mealName));
    }

    @Test
    public void addMealToMenuFailureMenuNotFound() {
        //given
        String mealName = "Filet z kurczaka";
        Integer menuId = 0;
        MealMenu mealMenu = new MealMenu(mealName, menuId);
        //when
        //then
        assertThrows(MenuNotFoundException.class, () -> menuService.addMealToMenu(mealMenu));
    }

    @Test
    public void addMealToMenuFailureInvalidMealNameOrId() {
        //given
        Season season = Season.SUMMER;
        String mealName = String.valueOf(0);
        Integer menuId = menuRepo.getBySeason(season).get().getMenuId();
        MealMenu mealMenu = new MealMenu(mealName, menuId);
        //when
        //then
        assertThrows(MealNotFoundException.class, () -> menuService.addMealToMenu(mealMenu));
    }

    @Test
    public void addMealToMenuFailureMealAlreadyAdded() {
        //given
        Season season = Season.SUMMER;
        String mealName = "Barszcz biały";
        Integer menuId = menuRepo.getBySeason(season).get().getMenuId();
        MealMenu mealMenu = new MealMenu(mealName, menuId);
        //when
        //then
        assertThrows(MealAlreadyAddedToMenuException.class, () -> menuService.addMealToMenu(mealMenu));
    }

    @Test
    public void removeMealFromMenuSuccess() {
        //given
        Season season = Season.SUMMER;
        String mealName = "Barszcz biały";
        Integer mealId = mealRepo.findByName(mealName).get().getMealId();
        Integer menuId = menuRepo.getBySeason(season).get().getMenuId();
        //when
        menuService.removeMealFromMenu(menuId, mealId);
        Set<String> mealsInMenu = menuRepo.getBySeason(season).get().getMeals().stream()
                .map(MealEntity::getName)
                .collect(Collectors.toSet());
        //then
        assertThat(mealsInMenu).hasSize(0);
    }

    @Test
    public void removeMealFromMenuFailureMealNotFound() {
        //given
        Season season = Season.SUMMER;
        Integer mealId = 0;
        Integer menuId = menuRepo.getBySeason(season).get().getMenuId();
        //when
        //then
        assertThrows(MealNotFoundException.class, () -> menuService.removeMealFromMenu(menuId, mealId));
    }

    @Test
    public void removeMealFromMenuFailureMenuNotFound() {
        //given
        String mealName = "Barszcz biały";
        Integer mealId = mealRepo.findByName(mealName).get().getMealId();
        Integer menuId = 0;
        //when
        //then
        assertThrows(MenuNotFoundException.class, () -> menuService.removeMealFromMenu(menuId, mealId));
    }

    private MenuEntity getMenu(Season season, List<MealEntity> meals) {
        return MenuEntity.builder()
                .season(season)
                .meals(new HashSet<>(meals))
                .build();
    }

    private MealEntity getMeal(String mealName, String typeName) {
        MealEntity meal = random(MealEntity.class);
        meal.setMealId(null);
        meal.setName(mealName);
        meal.setBest(false);
        meal.setType(getTypeEntity(typeName));
        meal.setPrice(BigDecimal.valueOf(20.5));
        meal.setMenus(null);
        meal.setIngredients(null);
        return meal;
    }

    private TypeEntity getTypeEntity(String typeName) {
        return typeRepo.findByName(Language.PL, typeName).orElseThrow();
    }

    private <T> T random(Class<T> type) {
        return Instancio.of(type)
                .withSetting(Keys.STRING_MIN_LENGTH, 3).withSetting(Keys.STRING_MAX_LENGTH, 3)
                .withSetting(Keys.COLLECTION_MIN_SIZE, 1).withSetting(Keys.COLLECTION_MAX_SIZE, 3)
                .withSetting(Keys.MAP_MIN_SIZE, 1).withSetting(Keys.MAP_MAX_SIZE, 1)
                .withSeed(seed++)
                .create();
    }
}
