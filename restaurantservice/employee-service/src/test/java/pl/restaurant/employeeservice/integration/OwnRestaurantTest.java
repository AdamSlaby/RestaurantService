package pl.restaurant.employeeservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import pl.restaurant.employeeservice.business.service.RestaurantServiceClient;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountClient;
import pl.restaurant.testdatabase.PostgresTest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "app.keycloak.client-secret=test",
        "eureka.client.enabled=false",
        "spring.cloud.service-registry.auto-registration.enabled=false"
})
class OwnRestaurantTest extends PostgresTest {
    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    @MockitoBean
    private RestaurantServiceClient restaurants;

    @MockitoBean
    private KeycloakAccountClient accounts;

    @AfterEach
    void clear() {
        jdbc.execute("truncate employee.schedule, employee.employee, employee.address");
    }

    @Test
    void aManagerDismissesOnlyEmployeesOfTheirOwnRestaurant() throws Exception {
        Long manager = employee(1L, "MANAGER");
        Long own = employee(1L, "COOK");
        Long another = employee(2L, "COOK");

        mvc.perform(as(manager, delete("/dismiss/" + own))).andExpect(status().isOk());
        mvc.perform(as(manager, delete("/dismiss/" + another))).andExpect(status().isForbidden());

        assertThat(isActive(own)).isFalse();
        assertThat(isActive(another)).isTrue();
    }

    private static MockHttpServletRequestBuilder as(Long managerId, MockHttpServletRequestBuilder request) {
        return request.with(jwt().jwt(token -> token.claim("preferred_username", "jan-" + managerId))
                .authorities(new SimpleGrantedAuthority("ROLE_manager")));
    }

    private Boolean isActive(Long employeeId) {
        return jdbc.queryForObject("select active from employee.employee where employee_id = ?", Boolean.class, employeeId);
    }

    private Long employee(Long restaurantId, String workstationCode) {
        Long address = jdbc.queryForObject("""
                insert into employee.address (city, street, house_nr, flat_nr, postcode)
                values ('Kraków', 'Długa', '2', '3', '30-001') returning address_id""", Long.class);
        return jdbc.queryForObject("""
                insert into employee.employee (restaurant_id, name, surname, pesel, account_nr, phone_nr, salary, active,
                                               employment_date, workstation_id, address_id)
                values (?, 'Jan', 'Kowalski', '06222157267', '61109010140000071219812874', '123456789', 5000, true,
                        '2026-01-01', (select workstation_id from employee.workstation where code = ?), ?)
                returning employee_id""", Long.class, restaurantId, workstationCode, address);
    }
}
