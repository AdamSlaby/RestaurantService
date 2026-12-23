package pl.restaurant.employeeservice.security;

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
import pl.restaurant.employeeservice.business.service.EmployeeService;
import pl.restaurant.employeeservice.business.service.WorkstationService;
import pl.restaurant.security.test.AuthorizationRulesContract;
import pl.restaurant.testdatabase.PostgresTest;

import java.util.stream.Stream;

import static pl.restaurant.security.test.AuthorizationRulesContract.secured;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "app.keycloak.client-secret=test",
        "app.keycloak.password=test",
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
    private EmployeeService employeeService;

    @MockitoBean
    private WorkstationService workstationService;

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
                secured(HttpMethod.POST, "/list", "manager", "admin"),
                secured(HttpMethod.GET, "/info/1", "manager", "admin"),
                secured(HttpMethod.POST, "/schedule/new", "manager", "admin"),
                secured(HttpMethod.POST, "/logout", "manager", "admin", "waiter"),
                secured(HttpMethod.POST, "/", "manager", "admin"),
                secured(HttpMethod.PUT, "/schedule", "manager", "admin"),
                secured(HttpMethod.PUT, "/1", "manager", "admin"),
                secured(HttpMethod.DELETE, "/dismiss/1", "manager", "admin"),
                secured(HttpMethod.DELETE, "/schedule/1", "manager", "admin"),
                secured(HttpMethod.GET, "/name/1", "admin"),
                secured(HttpMethod.GET, "/workstation", "manager", "admin")
        );
    }

    @Override
    public Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.POST, "/login"),
                Arguments.of(HttpMethod.GET, "/exist/1"),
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
