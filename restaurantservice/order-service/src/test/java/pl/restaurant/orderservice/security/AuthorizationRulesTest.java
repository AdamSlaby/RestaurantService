package pl.restaurant.orderservice.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;
import pl.restaurant.orderservice.business.configuration.Role;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.order.OrderService;
import pl.restaurant.orderservice.business.service.order.RestaurantOrderService;
import pl.restaurant.orderservice.business.service.payment.PaypalService;
import pl.restaurant.orderservice.business.service.payment.PayuService;
import pl.restaurant.orderservice.business.service.statistic.StatisticService;
import pl.restaurant.orderservice.integration.PostgresTest;

import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

@SpringBootTest
@AutoConfigureMockMvc
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "spring.rabbitmq.addresses=amqp://localhost",
        "app.keycloak.client-secret=test",
        "app.keycloak.password=test",
        "paypal.client.app=test",
        "paypal.client.secret=test",
        "payu.second-key=test",
        "payu.client-secret=test",
        "eureka.client.enabled=false",
        "spring.cloud.service-registry.auto-registration.enabled=false",
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.hbm2ddl.create_namespaces=true"
})
class AuthorizationRulesTest extends PostgresTest {
    private static final List<String> ROLES = Arrays.stream(Role.values()).map(Role::toString).collect(Collectors.toList());
    private static final String PAYU_BASIC_AUTHORIZATION = "Basic MTIzOnNlY3JldA==";

    @Autowired
    private MockMvc mvc;

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping handlerMapping;

    @MockitoBean
    private OnlineOrderService onlineOrderService;

    @MockitoBean
    private RestaurantOrderService restaurantOrderService;

    @MockitoBean
    private OrderService orderService;

    @MockitoBean
    private PaypalService paypalService;

    @MockitoBean
    private PayuService payuService;

    @MockitoBean
    private StatisticService statisticService;

    @BeforeEach
    void setUp() throws Exception {
        when(paypalService.createPayment(anyLong())).thenReturn("");
    }

    static Stream<Arguments> securedEndpoints() {
        return Stream.of(
                secured(HttpMethod.POST, "/list", "manager", "admin", "waiter"),
                secured(HttpMethod.GET, "/info/1", "manager", "admin", "waiter"),
                secured(HttpMethod.GET, "/active", "manager", "admin", "waiter"),
                secured(HttpMethod.POST, "/restaurant", "manager", "admin", "waiter"),
                secured(HttpMethod.PATCH, "/restaurant/1", "manager", "admin", "waiter"),
                secured(HttpMethod.PATCH, "/restaurant/update/1", "manager", "admin", "waiter"),
                secured(HttpMethod.PATCH, "/online/1", "manager", "admin", "waiter"),
                secured(HttpMethod.GET, "/statistic/income", "manager", "admin", "waiter"),
                secured(HttpMethod.GET, "/statistic/orders", "manager", "admin", "waiter"),
                secured(HttpMethod.GET, "/statistic/meals", "manager", "admin", "waiter"),
                secured(HttpMethod.GET, "/statistic/active", "manager", "admin", "waiter"),
                secured(HttpMethod.GET, "/statistic/hours", "manager", "admin", "waiter"),
                secured(HttpMethod.POST, "/statistic/", "manager", "admin")
        );
    }

    static Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.POST, "/reserve"),
                Arguments.of(HttpMethod.GET, "/pay/paypal/1"),
                Arguments.of(HttpMethod.GET, "/pay/cancel"),
                Arguments.of(HttpMethod.GET, "/pay/success"),
                Arguments.of(HttpMethod.GET, "/best"),
                // excluded from security by the WebSecurityCustomizer
                Arguments.of(HttpMethod.GET, "/pay/payu/1"),
                Arguments.of(HttpMethod.POST, "/pay/payu/notify?id=1"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
        );
    }

    static Stream<Arguments> deniedEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/favicon.ico"),
                Arguments.of(HttpMethod.POST, "/pay/payu/1"),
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

    @Test
    void payuNotificationWithBasicAuthorizationIsAccepted() throws Exception {
        String notification = "{\"order\": {\"status\": \"COMPLETED\"}}";
        assertThat(statusOf(request(HttpMethod.POST, "/pay/payu/notify?id=1")
                .header("Authorization", PAYU_BASIC_AUTHORIZATION)
                .contentType(MediaType.APPLICATION_JSON)
                .content(notification))).isEqualTo(200);
    }

    @Test
    void basicAuthorizationIsIgnoredElsewhere() throws Exception {
        assertThat(statusOf(request(HttpMethod.GET, "/best").header("Authorization", PAYU_BASIC_AUTHORIZATION)))
                .isEqualTo(200);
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
