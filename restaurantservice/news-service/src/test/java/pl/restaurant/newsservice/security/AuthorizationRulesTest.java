package pl.restaurant.newsservice.security;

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
import pl.restaurant.newsservice.business.service.EmployeeServiceClient;
import pl.restaurant.newsservice.business.service.NewsService;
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
    private NewsService newsService;

    @MockitoBean
    private EmployeeServiceClient employeeServiceClient;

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
                secured(HttpMethod.GET, "/details/1", "admin"),
                secured(HttpMethod.POST, "/list", "admin"),
                secured(HttpMethod.POST, "/", "admin"),
                secured(HttpMethod.PATCH, "/1", "admin"),
                secured(HttpMethod.DELETE, "/1", "admin")
        );
    }

    @Override
    public Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/image/missing.jpg"),
                Arguments.of(HttpMethod.GET, "/info/1"),
                Arguments.of(HttpMethod.GET, "/list/info?pageNr=0"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
        );
    }

    @Override
    public Stream<Arguments> deniedEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/favicon.ico"),
                Arguments.of(HttpMethod.PUT, "/1"),
                Arguments.of(HttpMethod.GET, "/not/mapped")
        );
    }
}
