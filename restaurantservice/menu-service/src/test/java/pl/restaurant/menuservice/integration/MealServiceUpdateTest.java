package pl.restaurant.menuservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.dictionary.Language;
import pl.restaurant.menuservice.api.request.Ingredient;
import pl.restaurant.menuservice.api.request.Meal;
import pl.restaurant.menuservice.business.exception.image.IncorrectImageExtensionException;
import pl.restaurant.menuservice.api.request.Order;
import pl.restaurant.menuservice.api.response.OrderValidation;
import pl.restaurant.menuservice.business.service.MealService;
import pl.restaurant.menuservice.business.service.client.SupplyServiceClient;
import pl.restaurant.menuservice.data.entity.IngredientEntity;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.MealIngredientEntity;
import pl.restaurant.menuservice.data.entity.MealIngredientId;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.entity.UnitEntity;
import pl.restaurant.menuservice.data.repository.IngredientRepo;
import pl.restaurant.menuservice.data.repository.MealIngredientRepo;
import pl.restaurant.menuservice.data.repository.MealRepo;
import pl.restaurant.menuservice.data.repository.TypeRepo;
import pl.restaurant.menuservice.data.repository.UnitRepo;
import pl.restaurant.testdatabase.PostgresTest;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

@SpringBootTest
@ActiveProfiles("test")
public class MealServiceUpdateTest extends PostgresTest {
    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    @Autowired
    private MealService mealService;

    @Autowired
    private MealRepo mealRepo;

    @Autowired
    private MealIngredientRepo mealIngredientRepo;

    @Autowired
    private IngredientRepo ingredientRepo;

    @Autowired
    private UnitRepo unitRepo;

    @Autowired
    private TypeRepo typeRepo;

    @MockitoBean
    private SupplyServiceClient supplyClient;

    @AfterEach
    public void clear() {
        mealIngredientRepo.deleteAll();
        mealRepo.deleteAll();
        ingredientRepo.deleteAll();
    }

    @Test
    public void updateMealThatFailsKeepsTheMealsIngredients() {
        //given
        TypeEntity type = typeRepo.findByName(Language.PL, "Dania główne").orElseThrow();
        UnitEntity unit = unitRepo.findByCode("G").orElseThrow();
        IngredientEntity eggs = ingredientRepo.save(new IngredientEntity("Jajka"));
        MealEntity meal = savedMealWithIngredient(type, eggs, unit, BigDecimal.valueOf(40));
        Meal update = update(type, ingredient(eggs, unit, BigDecimal.valueOf(50)))
                .image(new MockMultipartFile("photo.png", "photo.png", null, new byte[5]))
                .build();
        //when
        assertThatThrownBy(() -> mealService.updateMeal(meal.getMealId(), update))
                .isInstanceOf(IncorrectImageExtensionException.class);
        //then
        assertThat(quantitiesOf(meal)).containsOnlyKeys(eggs.getIngredientId());
        assertThat(quantitiesOf(meal).get(eggs.getIngredientId())).isEqualByComparingTo("40");
    }

    @Test
    public void updateMealCanKeepAnIngredientWithANewQuantity() {
        //given
        TypeEntity type = typeRepo.findByName(Language.PL, "Dania główne").orElseThrow();
        UnitEntity unit = unitRepo.findByCode("G").orElseThrow();
        IngredientEntity eggs = ingredientRepo.save(new IngredientEntity("Jajka"));
        MealEntity meal = savedMealWithIngredient(type, eggs, unit, BigDecimal.valueOf(40));
        //when
        mealService.updateMeal(meal.getMealId(), update(type, ingredient(eggs, unit, BigDecimal.valueOf(50))).build());
        //then
        assertThat(quantitiesOf(meal)).containsOnlyKeys(eggs.getIngredientId());
        assertThat(quantitiesOf(meal).get(eggs.getIngredientId())).isEqualByComparingTo("50");
    }

    @Test
    public void updateMealReplacesTheIngredients() {
        //given
        TypeEntity type = typeRepo.findByName(Language.PL, "Dania główne").orElseThrow();
        UnitEntity unit = unitRepo.findByCode("G").orElseThrow();
        IngredientEntity eggs = ingredientRepo.save(new IngredientEntity("Jajka"));
        IngredientEntity milk = ingredientRepo.save(new IngredientEntity("Mleko"));
        MealEntity meal = savedMealWithIngredient(type, eggs, unit, BigDecimal.valueOf(40));
        //when
        mealService.updateMeal(meal.getMealId(), update(type, ingredient(milk, unit, BigDecimal.valueOf(30))).build());
        //then
        assertThat(quantitiesOf(meal)).containsOnlyKeys(milk.getIngredientId());
    }

    @Test
    void theStockIsAskedForIngredientsWithTheCodeOfTheirUnit() {
        IngredientEntity eggs = ingredientRepo.save(new IngredientEntity("Jajka"));
        MealEntity meal = savedMealWithIngredient(typeRepo.findById(2).orElseThrow(), eggs,
                unitRepo.findByCode("G").orElseThrow(), BigDecimal.valueOf(40));

        mealService.validateOrders(1L, List.of(new Order(meal.getMealId(), 2, BigDecimal.valueOf(41))), "");

        ArgumentCaptor<List<OrderValidation>> asked = ArgumentCaptor.captor();
        verify(supplyClient).updateSupplies(eq(1L), asked.capture(), eq(""));
        assertThat(asked.getValue().getFirst().getIngredients()).extracting(view -> view.getUnit().getCode())
                .containsExactly("G");
    }

    @Test
    void theStockOfARefusedOrderIsGivenBackForTheRightDishes() {
        UnitEntity unit = unitRepo.findByCode("G").orElseThrow();
        TypeEntity type = typeRepo.findById(2).orElseThrow();
        MealEntity omelette = savedMealWithIngredient(type, ingredientRepo.save(new IngredientEntity("Jajka")), unit,
                BigDecimal.valueOf(40));
        MealEntity soup = savedMealWithIngredient("Zupa mleczna", type, ingredientRepo.save(new IngredientEntity("Mleko")),
                unit, BigDecimal.valueOf(300));

        mealService.rollbackOrderSupplies(1L, List.of(new Order(soup.getMealId(), 1, BigDecimal.TEN),
                new Order(omelette.getMealId(), 5, BigDecimal.TEN)), "");

        ArgumentCaptor<List<OrderValidation>> givenBack = ArgumentCaptor.captor();
        verify(supplyClient).rollbackOrderSupplies(eq(1L), givenBack.capture(), eq(""));
        assertThat(givenBack.getValue()).extracting(OrderValidation::getName, OrderValidation::getAmount,
                        dish -> dish.getIngredients().getFirst().getName())
                .containsExactly(tuple("Zupa mleczna", 1, "Mleko"), tuple("Omlet", 5, "Jajka"));
    }

    private MealEntity savedMealWithIngredient(TypeEntity type, IngredientEntity ingredient, UnitEntity unit,
                                               BigDecimal quantity) {
        return savedMealWithIngredient("Omlet", type, ingredient, unit, quantity);
    }

    private MealEntity savedMealWithIngredient(String name, TypeEntity type, IngredientEntity ingredient, UnitEntity unit,
                                               BigDecimal quantity) {
        MealEntity meal = mealRepo.save(MealEntity.builder()
                .name(name)
                .price(BigDecimal.valueOf(20.5))
                .imageKey("omlet.jpg")
                .isBest(false)
                .type(type)
                .build());
        mealIngredientRepo.save(MealIngredientEntity.builder()
                .mealIngredientId(new MealIngredientId(meal.getMealId(), ingredient.getIngredientId()))
                .meal(meal)
                .ingredient(ingredient)
                .unit(unit)
                .quantity(quantity)
                .build());
        return meal;
    }

    private Meal.MealBuilder update(TypeEntity type, Ingredient ingredient) {
        return Meal.builder()
                .name("Omlet")
                .typeId(type.getTypeId())
                .price(BigDecimal.valueOf(22.5))
                .ingredients(MAPPER.writeValueAsString(List.of(ingredient)));
    }

    private Ingredient ingredient(IngredientEntity ingredient, UnitEntity unit, BigDecimal amount) {
        return Ingredient.builder()
                .id(ingredient.getIngredientId())
                .name(ingredient.getName())
                .amount(amount)
                .unitId(unit.getUnitId())
                .build();
    }

    private Map<Integer, BigDecimal> quantitiesOf(MealEntity meal) {
        return mealIngredientRepo.findAll().stream()
                .filter(row -> row.getMealIngredientId().getMealId().equals(meal.getMealId()))
                .collect(Collectors.toMap(row -> row.getMealIngredientId().getIngredientId(),
                        MealIngredientEntity::getQuantity));
    }
}
