package pl.restaurant.menuservice.component;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import pl.restaurant.menuservice.business.service.IngredientService;
import pl.restaurant.menuservice.business.service.TypeService;
import pl.restaurant.menuservice.business.service.UnitService;
import pl.restaurant.testdatabase.PostgresTest;

import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TrailingSlashPathsTest extends PostgresTest {
    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private IngredientService ingredientService;

    @MockitoBean
    private TypeService typeService;

    @MockitoBean
    private UnitService unitService;

    static Stream<Arguments> pathsTheFrontendCalls() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/ingredient/"),
                Arguments.of(HttpMethod.GET, "/type/"),
                Arguments.of(HttpMethod.POST, "/type/"),
                Arguments.of(HttpMethod.GET, "/unit/")
        );
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("pathsTheFrontendCalls")
    void pathIsMappedExactly(HttpMethod method, String path) throws Exception {
        int status = mvc.perform(request(method, path).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andReturn().getResponse().getStatus();
        assertThat(status).isNotIn(404, 405);
    }
}
