package pl.restaurant.orderservice.security;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.access.AccessDeniedException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.provider.Arguments;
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
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.order.OrderService;
import pl.restaurant.orderservice.business.service.order.RestaurantOrderService;
import pl.restaurant.orderservice.business.service.payment.PaypalService;
import pl.restaurant.orderservice.business.service.payment.PayuService;
import pl.restaurant.orderservice.business.service.statistic.StatisticService;
import pl.restaurant.security.test.AuthorizationRulesContract;
import pl.restaurant.orderservice.business.service.statistic.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import java.util.stream.Stream;

import static org.mockito.Mockito.doThrow;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static pl.restaurant.security.test.AuthorizationRulesContract.secured;

@SpringBootTest
@AutoConfigureMockMvc
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "spring.rabbitmq.addresses=amqp://localhost",
        "app.keycloak.client-secret=test",
        "paypal.client.app=test",
        "paypal.client.secret=test",
        "payu.second-key=test",
        "payu.client-secret=test",
        "eureka.client.enabled=false",
        "spring.cloud.service-registry.auto-registration.enabled=false"
})
class AuthorizationRulesTest extends PostgresTest implements AuthorizationRulesContract {
    private static final String PAYU_BASIC_AUTHORIZATION = "Basic MTIzOnNlY3JldA==";

    @MockitoBean
    private RestaurantAccess restaurantAccess;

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
        when(paypalService.createPayment(anyLong(), any())).thenReturn("");
    }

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

    @Override
    public Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.POST, "/reserve"),
                Arguments.of(HttpMethod.POST, "/pay/paypal/1"),
                Arguments.of(HttpMethod.GET, "/pay/cancel"),
                Arguments.of(HttpMethod.GET, "/pay/success"),
                Arguments.of(HttpMethod.GET, "/best"),
                Arguments.of(HttpMethod.POST, "/pay/payu/1"),
                // excluded from security by the WebSecurityCustomizer
                Arguments.of(HttpMethod.POST, "/pay/payu/notify?id=1"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
        );
    }

    @Override
    public Stream<Arguments> deniedEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/favicon.ico"),
                Arguments.of(HttpMethod.GET, "/pay/payu/1"),
                Arguments.of(HttpMethod.GET, "/pay/paypal/1"),
                Arguments.of(HttpMethod.GET, "/not/mapped")
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {"income", "orders", "meals", "active", "hours"})
    void todaysStatisticsOfAnotherRestaurantAreForbidden(String statistic) throws Exception {
        doThrow(new AccessDeniedException("")).when(restaurantAccess).check(4L);

        assertThat(statusOf(request(HttpMethod.GET, "/statistic/" + statistic + "?rId=4")
                .with(user("user").roles("manager")))).isEqualTo(403);
    }

    @Test
    void aChartOfAnotherRestaurantIsForbidden() throws Exception {
        doThrow(new AccessDeniedException("")).when(restaurantAccess).check(4L);

        assertThat(statusOf(request(HttpMethod.POST, "/statistic/").with(user("user").roles("manager"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periodType\": \"YEAR\", \"period\": \"2026\", \"placeId\": 4}"))).isEqualTo(403);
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
}
