package pl.restaurant.menuservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.language.Language;
import pl.restaurant.menuservice.api.request.MealFilters;
import pl.restaurant.menuservice.api.request.SortDirection;
import pl.restaurant.menuservice.api.request.SortEvent;
import pl.restaurant.menuservice.api.response.MealShortInfo;
import pl.restaurant.menuservice.business.service.MealService;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.repository.MealRepo;
import pl.restaurant.menuservice.data.repository.TypeRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class MealListTest extends PostgresTest {
    private static final int MEALS = 18;

    @Autowired
    private MealService mealService;

    @Autowired
    private MealRepo mealRepo;

    @Autowired
    private TypeRepo typeRepo;

    private List<Integer> newestFirst;

    @BeforeEach
    void addMealsOfTwoTypesAtOnePrice() {
        TypeEntity soups = typeRepo.findByName(Language.PL, "Zupy").orElseThrow();
        TypeEntity desserts = typeRepo.findByName(Language.PL, "Desery").orElseThrow();
        newestFirst = IntStream.range(0, MEALS)
                .mapToObj(i -> savedMeal("Danie " + i, i % 2 == 0 ? soups : desserts))
                .toList().reversed();
    }

    @AfterEach
    void clear() {
        mealRepo.deleteAll();
    }

    @Test
    void theNewestMealsComeFirst() {
        assertThat(idsOnBothPages(null)).isEqualTo(newestFirst);
    }

    @Test
    void aSortTurnedOffGivesTheNewestMealsFirst() {
        assertThat(idsOnBothPages(new SortEvent("type", SortDirection.EMPTY))).isEqualTo(newestFirst);
    }

    @Test
    void mealsAtTheSamePriceComeNewestFirst() {
        assertThat(idsOnBothPages(new SortEvent("price", SortDirection.ASC))).isEqualTo(newestFirst);
    }

    @Test
    void mealsOfTheSameTypeComeNewestFirst() {
        List<Integer> desserts = IntStream.range(0, MEALS).filter(i -> i % 2 == 0).mapToObj(newestFirst::get).toList();
        List<Integer> soups = IntStream.range(0, MEALS).filter(i -> i % 2 == 1).mapToObj(newestFirst::get).toList();

        assertThat(idsOnBothPages(new SortEvent("type", SortDirection.ASC)))
                .isEqualTo(Stream.concat(desserts.stream(), soups.stream()).toList());
    }

    private List<Integer> idsOnBothPages(SortEvent sort) {
        return Stream.of(0, 1)
                .flatMap(page -> mealService.getMeals(new MealFilters(null, null, sort, page)).getMeals().stream())
                .map(MealShortInfo::getId)
                .toList();
    }

    private Integer savedMeal(String name, TypeEntity type) {
        return mealRepo.save(MealEntity.builder().name(name).price(BigDecimal.TEN).imageKey("meal.jpg").type(type)
                .build()).getMealId();
    }
}
