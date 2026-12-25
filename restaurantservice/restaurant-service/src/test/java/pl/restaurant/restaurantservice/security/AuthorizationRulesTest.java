package pl.restaurant.restaurantservice.security;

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
import pl.restaurant.restaurantservice.business.service.ReservationService;
import pl.restaurant.restaurantservice.business.service.RestaurantService;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.security.test.AuthorizationRulesContract;
import pl.restaurant.testdatabase.PostgresTest;

import java.util.stream.Stream;

import static pl.restaurant.security.test.AuthorizationRulesContract.secured;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "spring.rabbitmq.addresses=amqp://localhost",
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
    private RestaurantAccess restaurantAccess;

    @MockitoBean
    private RestaurantService restaurantService;

    @MockitoBean
    private ReservationService reservationService;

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
                secured(HttpMethod.GET, "/table", "admin"),
                secured(HttpMethod.DELETE, "/table", "admin"),
                secured(HttpMethod.GET, "/tables/1", "admin", "manager", "waiter"),
                secured(HttpMethod.GET, "/details/1", "admin"),
                secured(HttpMethod.POST, "/new", "admin"),
                secured(HttpMethod.PUT, "/1", "admin"),
                secured(HttpMethod.GET, "/reservation/info/1", "manager", "admin"),
                secured(HttpMethod.GET, "/reservation/list", "manager", "admin"),
                secured(HttpMethod.DELETE, "/reservation/1", "manager", "admin")
        );
    }

    @Override
    public Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/info/1"),
                Arguments.of(HttpMethod.GET, "/exist/1"),
                Arguments.of(HttpMethod.GET, "/short/1"),
                Arguments.of(HttpMethod.GET, "/"),
                Arguments.of(HttpMethod.GET, "/reservation/hours"),
                Arguments.of(HttpMethod.POST, "/reservation/"),
                Arguments.of(HttpMethod.GET, "/delivery-terms/1"),
                Arguments.of(HttpMethod.GET, "/exist/table/1"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
        );
    }

    @Override
    public Stream<Arguments> deniedEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/favicon.ico"),
                Arguments.of(HttpMethod.DELETE, "/1"),
                Arguments.of(HttpMethod.GET, "/not/mapped")
        );
    }
}
