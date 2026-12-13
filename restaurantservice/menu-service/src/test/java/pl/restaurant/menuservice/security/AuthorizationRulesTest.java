package pl.restaurant.menuservice.security;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpMethod;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import pl.restaurant.menuservice.business.configuration.Role;
import pl.restaurant.menuservice.business.service.IngredientService;
import pl.restaurant.menuservice.business.service.MealService;
import pl.restaurant.menuservice.business.service.MenuService;
import pl.restaurant.menuservice.business.service.TypeService;
import pl.restaurant.menuservice.business.service.UnitService;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:authorization",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "eureka.client.enabled=false",
        "spring.cloud.service-registry.auto-registration.enabled=false"
})
class AuthorizationRulesTest {
    private static final List<String> ROLES = Arrays.stream(Role.values()).map(Role::toString).collect(Collectors.toList());

    @Autowired
    private MockMvc mvc;

    @MockBean
    private MealService mealService;

    @MockBean
    private MenuService menuService;

    @MockBean
    private IngredientService ingredientService;

    @MockBean
    private TypeService typeService;

    @MockBean
    private UnitService unitService;

    static Stream<Arguments> securedEndpoints() {
        return Stream.of(
                secured(HttpMethod.GET, "/ingredient/", "manager", "admin"),
                secured(HttpMethod.GET, "/ingredient/map", "manager", "admin"),
                secured(HttpMethod.POST, "/ingredient/name", "manager", "admin"),
                secured(HttpMethod.GET, "/meal/info/1", "admin"),
                secured(HttpMethod.POST, "/meal/list", "admin"),
                secured(HttpMethod.GET, "/meal/all", "manager", "admin", "waiter"),
                secured(HttpMethod.POST, "/meal/", "admin"),
                secured(HttpMethod.PATCH, "/meal/1", "admin"),
                secured(HttpMethod.DELETE, "/meal/1", "admin"),
                secured(HttpMethod.POST, "/meal/rollback/1", "computer"),
                // BUG? "/meal/meals/{id}" is listed as public and later as computer; the later definition replaces the earlier one
                secured(HttpMethod.POST, "/meal/meals/1", "computer"),
                secured(HttpMethod.GET, "/type/", "admin"),
                secured(HttpMethod.POST, "/type/", "admin"),
                secured(HttpMethod.PUT, "/type/1", "admin"),
                secured(HttpMethod.GET, "/unit/", "admin"),
                secured(HttpMethod.GET, "/all", "admin"),
                secured(HttpMethod.DELETE, "/1", "admin"),
                // BUG? "/{id}" also matches any other one-segment path
                secured(HttpMethod.GET, "/favicon.ico", "admin")
        );
    }

    static Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/meal/best"),
                Arguments.of(HttpMethod.POST, "/meal/valid/1"),
                Arguments.of(HttpMethod.GET, "/dishes"),
                Arguments.of(HttpMethod.GET, "/dishes/list"),
                // BUG? no rule: public through anyRequest(), because supply-service calls it without a token
                Arguments.of(HttpMethod.POST, "/ingredient/exists"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
        );
    }

    static Stream<Arguments> rulesOverriddenByTheAdapter() {
        return Stream.of(
                // BUG? "/" is meant for admin only, but the adapter's logout setup permits "/" first
                Arguments.of(HttpMethod.POST, "/")
        );
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("securedEndpoints")
    void anonymousIsRejected(HttpMethod method, String path, List<String> allowed) throws Exception {
        assertThat(statusOf(anonymous(method, path))).isEqualTo(401);
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("securedEndpoints")
    void otherRolesAreForbidden(HttpMethod method, String path, List<String> allowed) throws Exception {
        for (String role : ROLES) {
            if (!allowed.contains(role))
                assertThat(statusOf(request(method, path).with(user("user").roles(role)))).as(role).isEqualTo(403);
        }
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("securedEndpoints")
    void allowedRolesPass(HttpMethod method, String path, List<String> allowed) throws Exception {
        for (String role : allowed)
            assertThat(statusOf(request(method, path).with(user("user").roles(role)))).as(role).isNotIn(401, 403);
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("publicEndpoints")
    void publicEndpointsAreOpen(HttpMethod method, String path) throws Exception {
        assertThat(statusOf(anonymous(method, path))).isNotIn(401, 403);
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("rulesOverriddenByTheAdapter")
    void overriddenRulesAreOpen(HttpMethod method, String path) throws Exception {
        assertThat(statusOf(anonymous(method, path))).isNotIn(401, 403);
        for (String role : ROLES)
            assertThat(statusOf(request(method, path).with(user("user").roles(role)))).as(role).isNotIn(401, 403);
    }

    private static MockHttpServletRequestBuilder anonymous(HttpMethod method, String path) {
        // without this header the adapter redirects to /sso/login instead of answering 401
        return request(method, path).header("X-Requested-With", "XMLHttpRequest");
    }

    private int statusOf(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request).andReturn().getResponse().getStatus();
    }

    private static Arguments secured(HttpMethod method, String path, String... roles) {
        return Arguments.of(method, path, Arrays.asList(roles));
    }
}
