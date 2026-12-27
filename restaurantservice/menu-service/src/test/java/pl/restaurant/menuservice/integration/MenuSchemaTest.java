package pl.restaurant.menuservice.integration;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.configuration.FluentConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.language.Language;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.MenuEntity;
import pl.restaurant.menuservice.data.entity.Season;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.entity.UnitEntity;
import pl.restaurant.menuservice.data.repository.MealRepo;
import pl.restaurant.menuservice.data.repository.MenuRepo;
import pl.restaurant.menuservice.data.repository.TypeRepo;
import pl.restaurant.menuservice.data.repository.UnitRepo;
import pl.restaurant.testdatabase.PostgresTest;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class MenuSchemaTest extends PostgresTest {
    @Autowired
    private DataSource dataSource;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private TypeRepo typeRepo;

    @Autowired
    private UnitRepo unitRepo;

    @Autowired
    private MealRepo mealRepo;

    @Autowired
    private MenuRepo menuRepo;

    @Test
    void theMigrationsCreateTheMenuSchemaThatTheEntitiesExpect() {
        assertThat(jdbcTemplate.queryForList(
                "select table_name from information_schema.tables where table_schema = 'menu' order by table_name",
                String.class)).containsExactly("dictionary", "flyway_schema_history", "ingredient", "meal", "meal_ingredient", "menu",
                "menu_meal", "type", "type_name", "unit");
        assertThat(jdbcTemplate.queryForList(
                "select version from menu.flyway_schema_history where success and version is not null order by installed_rank",
                String.class)).containsExactly("1", "2", "3", "4", "5", "6");
    }

    @Test
    void menusStoredByPolishSeasonNamesGetTheConstantNames() {
        FluentConfiguration upgrade = Flyway.configure().dataSource(dataSource).schemas("menu_upgrade")
                .locations("classpath:db/migration").cleanDisabled(false);
        try {
            upgrade.target("2").load().migrate();
            jdbcTemplate.update("insert into menu_upgrade.menu (season) values ('Zima'), ('Wiosna'), ('Lato'), ('Jesień')");

            upgrade.target("3").load().migrate();

            assertThat(jdbcTemplate.queryForList("select season from menu_upgrade.menu order by menu_id", String.class))
                    .containsExactly("WINTER", "SPRING", "SUMMER", "AUTUMN");
        } finally {
            upgrade.load().clean();
        }
    }

    @Test
    void theSeedHoldsTheUnitsAndMealTypesAndNewOnesGetTheNextId() {
        assertThat(jdbcTemplate.queryForList("select unit_id || ' ' || code from menu.unit order by unit_id",
                String.class)).containsExactly("1 KG", "2 DAG", "3 G", "4 L", "5 ML");
        assertThat(jdbcTemplate.queryForList("""
                select type_id || ' ' || string_agg(name, ' / ' order by language desc)
                from menu.type_name group by type_id order by type_id
                """, String.class)).containsExactly("1 Zupy / Soups", "2 Dania główne / Main courses", "3 Ryby / Fish",
                "4 Sałatki / Salads", "5 Desery / Desserts", "6 Napoje / Beverages");
        UnitEntity unit = unitRepo.save(UnitEntity.builder().code("PIECE").build());
        TypeEntity type = typeRepo.save(new TypeEntity(Map.of(Language.PL, "Przystawki", Language.EN, "Starters"),
                "type-default.jpg", 7));

        assertThat(unit.getUnitId()).isEqualTo(6);
        assertThat(type.getTypeId()).isEqualTo(7);
        unitRepo.delete(unit);
        typeRepo.delete(type);
    }

    @Test
    void aTypeAddedByHandKeepsItsNameInEveryLanguage() {
        FluentConfiguration upgrade = Flyway.configure().dataSource(dataSource).schemas("menu_upgrade")
                .locations("classpath:db/migration").cleanDisabled(false);
        try {
            upgrade.target("4").load().migrate();
            jdbcTemplate.update("insert into menu_upgrade.type (name) values ('Pizze')");

            upgrade.target("5").load().migrate();

            assertThat(jdbcTemplate.queryForList("""
                    select language || ' ' || name from menu_upgrade.type_name where type_id = 7 order by language
                    """, String.class)).containsExactly("EN Pizze", "PL Pizze");
        } finally {
            upgrade.load().clean();
        }
    }

    @Test
    void theFirstTypesGetTheirOwnImagesAndATypeAddedLaterTheDefaultOneInTheOrderTheyWereAdded() {
        FluentConfiguration upgrade = Flyway.configure().dataSource(dataSource).schemas("menu_upgrade")
                .locations("classpath:db/migration").cleanDisabled(false);
        try {
            upgrade.target("5").load().migrate();
            jdbcTemplate.update("insert into menu_upgrade.type default values");

            upgrade.target("6").load().migrate();

            assertThat(jdbcTemplate.queryForList("""
                    select type_id || ' ' || image_key from menu_upgrade.type order by display_order
                    """, String.class)).containsExactly("1 type-soups.jpg", "2 type-main-courses.jpg", "3 type-fish.jpg",
                    "4 type-salads.jpg", "5 type-desserts.jpg", "6 type-beverages.jpg", "7 type-default.jpg");
        } finally {
            upgrade.load().clean();
        }
    }

    @Test
    void aMealOnAMenuIsStoredAndReadBack() {
        TypeEntity type = typeRepo.findById(1).orElseThrow();
        MealEntity meal = MealEntity.builder().name("Pomidorowa").price(new BigDecimal("12.50"))
                .imageKey("pomidorowa.jpg").isBest(false).type(type).build();
        MenuEntity menu = menuRepo.save(MenuEntity.builder().season(Season.WINTER).meals(new HashSet<>(Set.of(meal))).build());
        Integer mealId = mealRepo.findByName("Pomidorowa").orElseThrow().getMealId();

        assertThat(menuRepo.getBySeason(Season.WINTER).orElseThrow().getMeals()).extracting(MealEntity::getName)
                .containsExactly("Pomidorowa");
        assertThat(jdbcTemplate.queryForObject("select price::text from menu.meal where meal_id = ?", String.class,
                mealId)).isEqualTo("12.50");
        menuRepo.deleteById(menu.getMenuId());
        mealRepo.deleteAll();
    }
}
