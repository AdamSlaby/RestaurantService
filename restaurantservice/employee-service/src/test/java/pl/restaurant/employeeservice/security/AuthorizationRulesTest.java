package pl.restaurant.employeeservice.security;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.junit.jupiter.api.Test;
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
import pl.restaurant.employeeservice.api.response.OwnProfile;
import pl.restaurant.employeeservice.business.service.AdministratorAccess;
import pl.restaurant.employeeservice.business.service.EmployeeService;
import pl.restaurant.employeeservice.business.service.WorkstationService;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.security.Role;
import pl.restaurant.security.test.AuthorizationRulesContract;
import pl.restaurant.testdatabase.PostgresTest;

import java.util.stream.Stream;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static pl.restaurant.security.test.AuthorizationRulesContract.secured;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "app.keycloak.client-secret=test",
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
    private AdministratorAccess administratorAccess;

    @MockitoBean
    private EmployeeService employeeService;

    @MockitoBean
    private WorkstationService workstationService;

    @Test
    void theOwnRestaurantIsAskedForByTheUsernameInTheToken() throws Exception {
        when(employeeService.getOwnRestaurantId("anna-7")).thenReturn(3L);

        mvc.perform(get("/own/restaurant").with(jwt().jwt(token -> token.claim("preferred_username", "anna-7"))
                        .authorities(new SimpleGrantedAuthority("ROLE_manager"))))
                .andExpect(status().isOk()).andExpect(content().string("3"));
    }

    @Test
    void theOwnProfileIsAskedForByTheUsernameAndTheHighestRoleInTheToken() throws Exception {
        when(employeeService.getOwnProfile("anna-7", Role.MANAGER)).thenReturn(new OwnProfile(7L, "Anna Nowak", "manager", 3L));

        mvc.perform(get("/own/profile").with(jwt().jwt(token -> token.claim("preferred_username", "anna-7"))
                        .authorities(new SimpleGrantedAuthority("ROLE_waiter"), new SimpleGrantedAuthority("ROLE_manager"))))
                .andExpect(status().isOk()).andExpect(content().json("""
                        {"employeeId": 7, "fullName": "Anna Nowak", "role": "manager", "restaurantId": 3}"""));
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
                secured(HttpMethod.POST, "/list", "manager", "admin"),
                secured(HttpMethod.GET, "/info/1", "manager", "admin"),
                secured(HttpMethod.POST, "/schedule/new", "manager", "admin"),
                secured(HttpMethod.POST, "/", "manager", "admin"),
                secured(HttpMethod.PUT, "/schedule", "manager", "admin"),
                secured(HttpMethod.PUT, "/1", "manager", "admin"),
                secured(HttpMethod.DELETE, "/dismiss/1", "manager", "admin"),
                secured(HttpMethod.DELETE, "/schedule/1", "manager", "admin"),
                secured(HttpMethod.GET, "/name/1", "admin"),
                secured(HttpMethod.GET, "/own/restaurant", "manager", "admin", "waiter"),
                secured(HttpMethod.GET, "/own/profile", "manager", "admin", "waiter"),
                secured(HttpMethod.GET, "/workstation", "manager", "admin")
        );
    }

    @Override
    public Stream<Arguments> publicEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/exist/1"),
                Arguments.of(HttpMethod.GET, "/v3/api-docs")
        );
    }

    @Override
    public Stream<Arguments> deniedEndpoints() {
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/favicon.ico"),
                Arguments.of(HttpMethod.POST, "/login"),
                Arguments.of(HttpMethod.POST, "/logout"),
                Arguments.of(HttpMethod.DELETE, "/1"),
                Arguments.of(HttpMethod.GET, "/not/mapped")
        );
    }
}
