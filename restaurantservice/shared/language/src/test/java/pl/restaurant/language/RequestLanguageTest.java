package pl.restaurant.language;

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

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(classes = RequestLanguageTest.Application.class)
@AutoConfigureMockMvc
class RequestLanguageTest {
    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private RequestLanguage requestLanguage;

    @ParameterizedTest(name = "{0} is {1}")
    @CsvSource(delimiter = '|', value = {"en | EN", "en-GB | EN", "de, en;q=0.8, pl;q=0.5 | EN", "pl-PL | PL", "de | PL"})
    void theLanguageIsTheFirstOneOfTheHeaderThatTheApplicationHas(String header, String language) {
        assertThat(mvc.get().uri("/language").header("Accept-Language", header)).hasBodyTextEqualTo(language);
    }

    @Test
    void theLanguageIsPolishWithoutTheHeaderAndOutsideARequest() {
        assertThat(mvc.get().uri("/language")).hasBodyTextEqualTo("PL");
        assertThat(requestLanguage.current()).isEqualTo(Language.PL);
    }

    @SpringBootApplication
    static class Application {
        @RestController
        static class LanguageController {
            private final RequestLanguage requestLanguage;

            LanguageController(RequestLanguage requestLanguage) {
                this.requestLanguage = requestLanguage;
            }

            @GetMapping("/language")
            String language() {
                return requestLanguage.current().name();
            }
        }
    }
}
