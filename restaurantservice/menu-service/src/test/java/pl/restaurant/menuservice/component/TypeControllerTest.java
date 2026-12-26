package pl.restaurant.menuservice.component;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.menuservice.business.service.MenuService;
import pl.restaurant.testdatabase.PostgresTest;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TypeControllerTest extends PostgresTest {
    private static final String IMAGES = "http://localhost:9000/menu/image/";
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0};

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private MenuService menuService;

    @Autowired
    private FileStoragePolicy fileStoragePolicy;

    @AfterEach
    void restoreTheSeed() throws IOException {
        Files.deleteIfExists(stored(imageKey(1)));
        jdbcTemplate.update("update menu.type set display_order = type_id");
        jdbcTemplate.update("update menu.type set image_key = 'type-soups.jpg' where type_id = 1");
        jdbcTemplate.update("delete from menu.type where type_id > 6");
        jdbcTemplate.update("""
                update menu.type_name set name = case language when 'PL' then 'Zupy' else 'Soups' end where type_id = 1
                """);
    }

    @ParameterizedTest
    @CsvSource({"pl, Zupy", "en, Soups"})
    void theTypesAreNamedInTheLanguageOfTheRequestAndCarryBothNames(String language, String name) {
        MvcTestResult types = mvc.get().uri("/type/").header("Accept-Language", language).exchange();

        assertThat(types).bodyJson().extractingPath("$[0]")
                .isEqualTo(Map.of("id", 1, "name", name, "names", Map.of("PL", "Zupy", "EN", "Soups"),
                        "imageUrl", IMAGES + "type-soups.jpg", "onMenu", false));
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
                .bodyJson().extractingPath("$.names.EN").isEqualTo("Starters");
        assertThat(names()).isEqualTo("Przystawki / Starters");
    }

    @Test
    void oneNameOfATypeCanChangeWhileTheOtherStays() {
        assertThat(send(HttpMethod.PUT, "/type/1", "Zupy", "Broths")).hasStatusOk();

        assertThat(jdbcTemplate.queryForObject("select name from menu.type_name where type_id = 1 and language = 'EN'", String.class))
                .isEqualTo("Broths");
    }

    @ParameterizedTest(name = "{0} / {1}")
    @CsvSource(value = {
            "Ryby, Pike, names[PL], errors.dishType.nameTaken",
            "Szczupak, Fish, names[EN], errors.dishType.nameTaken",
            "'', Pike, names[PL], errors.dishType.nameRequired",
            "Szczupak, NULL, names[EN], errors.dishType.nameRequired",
            "Szczupak, Sixteen letters., names[EN], errors.dishType.nameTooLong"
    }, nullValues = "NULL")
    void aRefusedNameIsReportedUnderItsOwnField(String namePl, String nameEn, String field, String message) {
        for (MvcTestResult refused : new MvcTestResult[]{send(HttpMethod.POST, "/type/", namePl, nameEn),
                send(HttpMethod.PUT, "/type/1", namePl, nameEn)}) {
            assertThat(refused).hasStatus(HttpStatus.BAD_REQUEST)
                    .bodyJson().isStrictlyEqualTo("{\"%s\": \"%s\"}".formatted(field, message));
        }
    }

    @Test
    void aLanguageLeftOutIsReportedAsAMissingName() {
        assertThat(mvc.post().uri("/type/").contentType(MediaType.APPLICATION_JSON)
                .content("{\"names\": {\"PL\": \"Szczupak\"}}")).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().isStrictlyEqualTo("{\"names[EN]\": \"errors.dishType.nameRequired\"}");
    }

    @Test
    void onlyATypeWithADishOnTheCurrentSeasonsMenuIsOnTheMenu() {
        String current = menuService.getCurrentSeason().name();
        String other = current.equals("SUMMER") ? "WINTER" : "SUMMER";
        jdbcTemplate.update("""
                insert into menu.meal (meal_id, name, price, image_key, is_best, type_id)
                values (101, 'Rosół', 10, 'rosol.jpg', false, 1), (102, 'Dorsz', 30, 'dorsz.jpg', false, 3),
                       (103, 'Grecka', 20, 'grecka.jpg', false, 4)
                """);
        jdbcTemplate.update("insert into menu.menu (menu_id, season) values (101, ?), (102, ?)", current, other);
        jdbcTemplate.update("insert into menu.menu_meal (menu_id, meal_id) values (101, 101), (102, 102)");

        assertThat(mvc.get().uri("/type/")).bodyJson().extractingPath("$[?(@.onMenu == true)].id").asArray().containsExactly(1);
    }

    @Test
    void aNewTypeComesLastWithTheDefaultImage() {
        assertThat(order("[6, 1, 2, 3, 4, 5]")).hasStatusOk();

        assertThat(send(HttpMethod.POST, "/type/", "Przystawki", "Starters")).hasStatusOk()
                .bodyJson().extractingPath("$.imageUrl").isEqualTo(IMAGES + "type-default.jpg");
        assertThat(mvc.get().uri("/type/")).bodyJson().extractingPath("$[6].name").isEqualTo("Przystawki");
    }

    @Test
    void theTypesAreListedInTheOrderTheyWerePutIn() {
        assertThat(order("[3, 1, 2, 6, 5, 4]")).hasStatusOk()
                .bodyJson().extractingPath("$[*].id").asArray().containsExactly(3, 1, 2, 6, 5, 4);

        assertThat(mvc.get().uri("/type/")).bodyJson().extractingPath("$[*].id").asArray()
                .containsExactly(3, 1, 2, 6, 5, 4);
    }

    @ParameterizedTest
    @ValueSource(strings = {"[2, 1, 3, 4, 5]", "[2, 1, 3, 4, 5, 6, 7]", "[2, 1, 3, 4, 5, 5]", "[2, 1, 3, 4, 5, 6, 6]"})
    void anOrderThatDoesNotNameEveryTypeOnceIsRefused(String ids) {
        assertThat(order(ids)).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().isStrictlyEqualTo("{\"type\": \"errors.dishType.orderOutdated\"}");

        assertThat(mvc.get().uri("/type/")).bodyJson().extractingPath("$[*].id").asArray()
                .containsExactly(1, 2, 3, 4, 5, 6);
    }

    @Test
    void aTypesNewImageReplacesTheOneStoredBefore() {
        assertThat(sendImage(1, JPEG)).hasStatusOk();
        Path first = stored(imageKey(1));
        assertThat(first).exists();

        assertThat(sendImage(1, JPEG)).hasStatusOk()
                .bodyJson().extractingPath("$.imageUrl").isEqualTo(IMAGES + imageKey(1));

        assertThat(stored(imageKey(1))).exists().isNotEqualTo(first);
        assertThat(first).doesNotExist();
    }

    @Test
    void aFileThatIsNoImageIsRefusedAndTheTypeKeepsItsImage() {
        assertThat(sendImage(1, "text".getBytes())).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().isStrictlyEqualTo("{\"image\": \"errors.image.typeNotSupported\"}");

        assertThat(imageKey(1)).isEqualTo("type-soups.jpg");
    }

    @Test
    void anImageChangeWithoutAFileIsRefused() {
        assertThat(mvc.put().uri("/type/1/image").multipart()).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().isStrictlyEqualTo("{\"image\": \"errors.image.required\"}");
    }

    private MvcTestResult sendImage(int typeId, byte[] content) {
        return mvc.put().uri("/type/{id}/image", typeId).multipart()
                .file(new MockMultipartFile("image", "photo.jpg", null, content)).exchange();
    }

    private MvcTestResult order(String ids) {
        return mvc.put().uri("/type/order").contentType(MediaType.APPLICATION_JSON).content(ids).exchange();
    }

    private String imageKey(int typeId) {
        return jdbcTemplate.queryForObject("select image_key from menu.type where type_id = ?", String.class, typeId);
    }

    private Path stored(String key) {
        return fileStoragePolicy.basePath().resolve(key);
    }

    private MvcTestResult send(HttpMethod method, String uri, String namePl, String nameEn) {
        String body = "{\"names\": {\"PL\": %s, \"EN\": %s}}".formatted(quoted(namePl), quoted(nameEn));
        return mvc.method(method).uri(uri).contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    private static String quoted(String value) {
        return value == null ? "null" : '"' + value + '"';
    }

    private String names() {
        return jdbcTemplate.queryForObject("""
                select string_agg(name, ' / ' order by language desc)
                from menu.type_name group by type_id order by type_id desc limit 1
                """, String.class);
    }
}
