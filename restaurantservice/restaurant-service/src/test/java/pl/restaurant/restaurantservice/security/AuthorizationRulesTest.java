package pl.restaurant.restaurantservice.security;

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
import pl.restaurant.restaurantservice.business.configuration.Role;
import pl.restaurant.restaurantservice.business.service.ReservationService;
import pl.restaurant.restaurantservice.business.service.RestaurantService;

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
        "spring.rabbitmq.addresses=amqp://localhost",
        "eureka.client.enabled=false",
        "spring.cloud.service-registry.auto-registration.enabled=false"
})
class AuthorizationRulesTest {
    private static final List<String> ROLES = Arrays.stream(Role.values()).map(Role::toString).collect(Collectors.toList());

    @Autowired
    private MockMvc mvc;

    @MockBean
    private RestaurantService restaurantService;

    @MockBean
    private ReservationService reservationService;

    static Stream<Arguments> securedEndpoints() {
        return Stream.of(
                secured(HttpMethod.GET, "/table", "admin"),
                secured(HttpMethod.DELETE, "/table", "admin"),
                secured(HttpMethod.GET, "/tables/1", "admin", "manager", "waiter"),
                secured(HttpMethod.GET, "/details/1", "admin"),
                secured(HttpMethod.POST, "/new", "admin"),
                // BUG? "/{id}" is listed twice in KeycloakSecurityConf
                secured(HttpMethod.PUT, "/1", "admin"),
                // BUG? "/{id}" also matches any other one-segment path
                secured(HttpMethod.GET, "/favicon.ico", "admin"),
                secured(HttpMethod.GET, "/reservation/info/1", "manager", "admin"),
                secured(HttpMethod.GET, "/reservation/list", "manager", "admin"),
                secured(HttpMethod.DELETE, "/reservation/1", "manager", "admin")
        );
    }

    static Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/info/1"),
                Arguments.of(HttpMethod.GET, "/exist/1"),
                Arguments.of(HttpMethod.GET, "/short/1"),
                Arguments.of(HttpMethod.GET, "/"),
                Arguments.of(HttpMethod.GET, "/reservation/hours"),
                Arguments.of(HttpMethod.POST, "/reservation/"),
                // no rule of their own: public through anyRequest().permitAll()
                Arguments.of(HttpMethod.GET, "/fee/1"),
                Arguments.of(HttpMethod.GET, "/exist/table/1"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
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
