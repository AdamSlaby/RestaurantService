package pl.restaurant.menuservice.component;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import pl.restaurant.testdatabase.PostgresTest;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TypeControllerTest extends PostgresTest {
    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @AfterEach
    void restoreTheSeed() {
        jdbcTemplate.update("delete from menu.type where type_id > 6");
        jdbcTemplate.update("update menu.type set name_pl = 'Zupy', name_en = 'Soups' where type_id = 1");
    }

    @ParameterizedTest
    @CsvSource({"pl, Zupy", "en, Soups"})
    void theTypesAreNamedInTheLanguageOfTheRequestAndCarryBothNames(String language, String name) {
        MvcTestResult types = mvc.get().uri("/type/").header("Accept-Language", language).exchange();

        assertThat(types).bodyJson().extractingPath("$[0]")
                .hasToString("{id=1, name=%s, namePl=Zupy, nameEn=Soups}".formatted(name));
        assertThat(types).bodyJson().extractingPath("$.length()").isEqualTo(6);
    }

    @ParameterizedTest
    @CsvSource({"pl, 'Dania główne,Zupy'", "en, 'Soups,Main courses'"})
    void theMealListSortsTypesByTheirNameInTheLanguageOfTheRequest(String language, String types) {
        jdbcTemplate.update("""
                insert into menu.meal (name, price, image_key, is_best, type_id)
                values ('Rosół', 10, 'rosol.jpg', false, 1), ('Schabowy', 30, 'schabowy.jpg', false, 2)
                """);
        String sorted = """
                {"pageNr": 0, "sortEvent": {"column": "type", "direction": "%s"}}
                """.formatted(language.equals("pl") ? "ASC" : "DESC");

        MvcTestResult meals = mvc.post().uri("/meal/list").header("Accept-Language", language)
                .contentType(MediaType.APPLICATION_JSON).content(sorted).exchange();

        assertThat(meals).bodyJson().extractingPath("$.meals[*].type").asArray().containsExactly((Object[]) types.split(","));
    }

    @Test
    void aTypeIsAddedWithANameInEachLanguage() {
        assertThat(send(HttpMethod.POST, "/type/", "Przystawki", "Starters")).hasStatusOk()
                .bodyJson().extractingPath("$.nameEn").isEqualTo("Starters");
        assertThat(names()).isEqualTo("Przystawki / Starters");
    }

    @Test
    void oneNameOfATypeCanChangeWhileTheOtherStays() {
        assertThat(send(HttpMethod.PUT, "/type/1", "Zupy", "Broths")).hasStatusOk();

        assertThat(jdbcTemplate.queryForObject("select name_en from menu.type where type_id = 1", String.class))
                .isEqualTo("Broths");
    }

    @ParameterizedTest(name = "{0} / {1}")
    @CsvSource(value = {
            "Ryby, Pike, namePl, errors.dishType.nameTaken",
            "Szczupak, Fish, nameEn, errors.dishType.nameTaken",
            "'', Pike, namePl, errors.dishType.nameRequired",
            "Szczupak, NULL, nameEn, errors.dishType.nameRequired",
            "Szczupak, Sixteen letters., nameEn, errors.dishType.nameTooLong"
    }, nullValues = "NULL")
    void aRefusedNameIsReportedUnderItsOwnField(String namePl, String nameEn, String field, String message) {
        for (MvcTestResult refused : new MvcTestResult[]{send(HttpMethod.POST, "/type/", namePl, nameEn),
                send(HttpMethod.PUT, "/type/1", namePl, nameEn)}) {
            assertThat(refused).hasStatus(HttpStatus.BAD_REQUEST)
                    .bodyJson().isStrictlyEqualTo("{\"%s\": \"%s\"}".formatted(field, message));
        }
    }

    private MvcTestResult send(HttpMethod method, String uri, String namePl, String nameEn) {
        String body = "{\"namePl\": %s, \"nameEn\": %s}".formatted(quoted(namePl), quoted(nameEn));
        return mvc.method(method).uri(uri).contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    private static String quoted(String value) {
        return value == null ? "null" : '"' + value + '"';
    }

    private String names() {
        return jdbcTemplate.queryForObject(
                "select name_pl || ' / ' || name_en from menu.type order by type_id desc limit 1", String.class);
    }
}
