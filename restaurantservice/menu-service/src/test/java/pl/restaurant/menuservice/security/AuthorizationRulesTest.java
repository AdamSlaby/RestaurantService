package pl.restaurant.menuservice.security;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.HttpMethod;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;
import pl.restaurant.menuservice.business.configuration.Role;
import pl.restaurant.menuservice.business.service.IngredientService;
import pl.restaurant.menuservice.business.service.MealService;
import pl.restaurant.menuservice.business.service.MenuService;
import pl.restaurant.menuservice.business.service.TypeService;
import pl.restaurant.menuservice.business.service.UnitService;

import java.util.Arrays;
import java.util.List;
import java.util.Set;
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
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.hbm2ddl.create_namespaces=true",
        "eureka.client.enabled=false",
        "spring.cloud.service-registry.auto-registration.enabled=false"
})
class AuthorizationRulesTest {
    private static final List<String> ROLES = Arrays.stream(Role.values()).map(Role::toString).collect(Collectors.toList());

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

    static Stream<Arguments> securedEndpoints() {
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
                secured(HttpMethod.GET, "/type/", "admin"),
                secured(HttpMethod.POST, "/type/", "admin"),
                secured(HttpMethod.PUT, "/type/1", "admin"),
                secured(HttpMethod.GET, "/unit/", "admin"),
                secured(HttpMethod.GET, "/all", "admin"),
                secured(HttpMethod.DELETE, "/1", "admin"),
                secured(HttpMethod.POST, "/", "admin")
        );
    }

    static Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/meal/best"),
                Arguments.of(HttpMethod.POST, "/meal/valid/1"),
                Arguments.of(HttpMethod.GET, "/dishes"),
                Arguments.of(HttpMethod.GET, "/dishes/list"),
                Arguments.of(HttpMethod.GET, "/image/missing.jpg"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
        );
    }

    static Stream<Arguments> deniedEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/favicon.ico"),
                Arguments.of(HttpMethod.GET, "/1"),
                Arguments.of(HttpMethod.GET, "/not/mapped")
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
    @MethodSource("deniedEndpoints")
    void unlistedRequestsAreDenied(HttpMethod method, String path) throws Exception {
        assertThat(statusOf(anonymous(method, path))).isEqualTo(401);
        for (String role : ROLES)
            assertThat(statusOf(request(method, path).with(user("user").roles(role)))).as(role).isEqualTo(403);
    }

    @Test
    void everyEndpointIsReachableBySomeone() throws Exception {
        for (RequestMappingInfo info : handlerMapping.getHandlerMethods().keySet()) {
            Set<RequestMethod> methods = info.getMethodsCondition().getMethods();
            for (String pattern : info.getPatternValues()) {
                String path = pattern.isEmpty() ? "/" : pattern.replaceAll("\\{[^}]+}", "1");
                for (RequestMethod requestMethod : methods.isEmpty() ? Set.of(RequestMethod.GET) : methods) {
                    HttpMethod method = HttpMethod.valueOf(requestMethod.name());
                    boolean reachable = !List.of(401, 403).contains(statusOf(anonymous(method, path)));
                    for (String role : ROLES)
                        reachable |= !List.of(401, 403).contains(statusOf(request(method, path).with(user("user").roles(role))));
                    assertThat(reachable).as(method + " " + path).isTrue();
                }
            }
        }
    }

    private static MockHttpServletRequestBuilder anonymous(HttpMethod method, String path) {
        return request(method, path);
    }

    private int statusOf(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request).andReturn().getResponse().getStatus();
    }

    private static Arguments secured(HttpMethod method, String path, String... roles) {
        return Arguments.of(method, path, Arrays.asList(roles));
    }
}
