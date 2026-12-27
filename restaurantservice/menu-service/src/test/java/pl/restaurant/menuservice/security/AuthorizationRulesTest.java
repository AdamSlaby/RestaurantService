package pl.restaurant.menuservice.security;

import org.junit.jupiter.params.provider.Arguments;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.HttpMethod;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;
import pl.restaurant.menuservice.business.service.IngredientService;
import pl.restaurant.menuservice.business.service.MealService;
import pl.restaurant.menuservice.business.service.MenuService;
import pl.restaurant.menuservice.business.service.TypeService;
import pl.restaurant.menuservice.business.service.UnitService;
import pl.restaurant.security.test.AuthorizationRulesContract;
import pl.restaurant.testdatabase.PostgresTest;

import java.util.stream.Stream;

import static pl.restaurant.security.test.AuthorizationRulesContract.secured;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "eureka.client.enabled=false",
        "spring.cloud.service-registry.auto-registration.enabled=false"
})
class AuthorizationRulesTest extends PostgresTest implements AuthorizationRulesContract {
    @Autowired
    private MockMvc mvc;

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping handlerMapping;

    @MockitoBean
    private MealService mealService;

    @MockitoBean
    private MenuService menuService;

    @MockitoBean
    private IngredientService ingredientService;

    @MockitoBean
    private TypeService typeService;

    @MockitoBean
    private UnitService unitService;

    @Override
    public MockMvc mvc() {
        return mvc;
    }

    @Override
    public RequestMappingHandlerMapping handlerMapping() {
        return handlerMapping;
    }

    @Override
    public Stream<Arguments> securedEndpoints() {
        return Stream.of(
                secured(HttpMethod.GET, "/ingredient/", "manager", "admin"),
                secured(HttpMethod.GET, "/ingredient/map", "manager", "admin"),
                secured(HttpMethod.POST, "/ingredient/name", "manager", "admin"),
                secured(HttpMethod.POST, "/ingredient/exists", "manager", "admin"),
                secured(HttpMethod.GET, "/meal/info/1", "admin"),
                secured(HttpMethod.POST, "/meal/list", "admin"),
                secured(HttpMethod.GET, "/meal/all", "manager", "admin", "waiter"),
                secured(HttpMethod.POST, "/meal/", "admin"),
                secured(HttpMethod.PATCH, "/meal/1", "admin"),
                secured(HttpMethod.DELETE, "/meal/1", "admin"),
                secured(HttpMethod.POST, "/meal/rollback/1", "computer"),
                secured(HttpMethod.POST, "/meal/meals/1", "computer"),
                secured(HttpMethod.POST, "/type/", "admin"),
                secured(HttpMethod.PUT, "/type/1", "admin"),
                secured(HttpMethod.PUT, "/type/1/image", "admin"),
                secured(HttpMethod.PUT, "/type/order", "admin"),
                secured(HttpMethod.GET, "/unit/", "admin"),
                secured(HttpMethod.GET, "/all", "admin"),
                secured(HttpMethod.DELETE, "/1", "admin"),
                secured(HttpMethod.POST, "/", "admin")
        );
    }

    @Override
    public Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/type/"),
                Arguments.of(HttpMethod.GET, "/meal/best"),
                Arguments.of(HttpMethod.POST, "/meal/valid/1"),
                Arguments.of(HttpMethod.GET, "/dishes"),
                Arguments.of(HttpMethod.GET, "/dishes/list"),
                Arguments.of(HttpMethod.GET, "/image/missing.jpg"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
        );
    }

    @Override
    public Stream<Arguments> deniedEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/favicon.ico"),
                Arguments.of(HttpMethod.GET, "/1"),
                Arguments.of(HttpMethod.GET, "/not/mapped")
        );
    }
}
