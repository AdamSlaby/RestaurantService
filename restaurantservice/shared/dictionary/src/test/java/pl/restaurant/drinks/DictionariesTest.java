package pl.restaurant.drinks;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.restaurant.dictionary.Dictionaries;
import pl.restaurant.testdatabase.PostgresTest;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(classes = DictionariesTest.Application.class)
@AutoConfigureMockMvc
class DictionariesTest extends PostgresTest {
    private static final String POLISH = "{WATER=Woda, JUICE=Sok, COMPOTE=Kompot}";
    private static final String ENGLISH = "{WATER=Water, JUICE=Juice, COMPOTE=Kompot}";

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private Dictionaries dictionaries;

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {"en", "en-GB", "EN", "de, en;q=0.8, pl;q=0.5"})
    void theTextsAreEnglishForAnEnglishRequestAndPolishWhereACodeHasNoEnglishText(String header) {
        assertThat(mvc.get().uri("/drinks").header("Accept-Language", header)).hasBodyTextEqualTo(ENGLISH);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {"pl", "pl-PL", "de", "pl, en;q=0.9"})
    void theTextsArePolishForAPolishRequestAndForAnUnknownLanguage(String header) {
        assertThat(mvc.get().uri("/drinks").header("Accept-Language", header)).hasBodyTextEqualTo(POLISH);
    }

    @Test
    void theTextsArePolishWithoutTheHeaderAndOutsideARequest() {
        assertThat(mvc.get().uri("/drinks")).hasBodyTextEqualTo(POLISH);
        assertThat(dictionaries.texts("drink")).hasToString(POLISH);
    }

    @Test
    void anUnknownDictionaryIsEmpty() {
        assertThat(dictionaries.texts("plate")).isEqualTo(Map.of());
    }

    @SpringBootApplication
    static class Application {
        @RestController
        static class DrinkController {
            private final Dictionaries dictionaries;

            DrinkController(Dictionaries dictionaries) {
                this.dictionaries = dictionaries;
            }

            @GetMapping("/drinks")
            String drinks() {
                return dictionaries.texts("drink").toString();
            }
        }
    }
}
