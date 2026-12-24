package pl.restaurant.supplyservice.component;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import pl.restaurant.testdatabase.PostgresTest;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UnitListTest extends PostgresTest {
    private static final String UNITS = """
            [{"id": 1, "code": "KG", "name": "kg"}, {"id": 2, "code": "DAG", "name": "dag"},
             {"id": 3, "code": "G", "name": "g"}, {"id": 4, "code": "L", "name": "l"},
             {"id": 5, "code": "ML", "name": "ml"}]
            """;

    @Autowired
    private MockMvcTester mvc;

    @ParameterizedTest
    @ValueSource(strings = {"pl", "en"})
    void theUnitsComeInOrderWithTheirCodesAndNamesInEveryLanguage(String language) {
        assertThat(mvc.get().uri("/unit/").header("Accept-Language", language)).bodyJson().isStrictlyEqualTo(UNITS);
    }
}
