package pl.restaurant.supplyservice.security;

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
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.supplyservice.business.service.InvoiceService;
import pl.restaurant.supplyservice.business.service.SupplyService;
import pl.restaurant.supplyservice.business.service.UnitService;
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
    private RestaurantAccess restaurantAccess;

    @MockitoBean
    private SupplyService supplyService;

    @MockitoBean
    private InvoiceService invoiceService;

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
                secured(HttpMethod.GET, "/invoice/?nr=1", "admin", "manager"),
                secured(HttpMethod.GET, "/invoice/tax-types", "admin", "manager"),
                secured(HttpMethod.POST, "/invoice/list", "admin", "manager"),
                secured(HttpMethod.POST, "/invoice/", "admin", "manager"),
                secured(HttpMethod.PUT, "/invoice/?nr=1", "admin", "manager"),
                secured(HttpMethod.GET, "/list/1", "admin", "manager"),
                secured(HttpMethod.POST, "/", "admin", "manager"),
                secured(HttpMethod.PUT, "/", "admin", "manager"),
                secured(HttpMethod.PUT, "/update/1", "computer"),
                secured(HttpMethod.PUT, "/rollback/1", "computer"),
                secured(HttpMethod.GET, "/unit/", "admin", "manager")
        );
    }

    @Override
    public Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.POST, "/1"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
        );
    }

    @Override
    public Stream<Arguments> deniedEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/favicon.ico"),
                Arguments.of(HttpMethod.GET, "/1"),
                Arguments.of(HttpMethod.GET, "/invoice/1"),
                Arguments.of(HttpMethod.GET, "/not/mapped")
        );
    }
}
