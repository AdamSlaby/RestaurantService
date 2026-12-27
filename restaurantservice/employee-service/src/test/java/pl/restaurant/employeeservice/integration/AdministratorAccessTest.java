package pl.restaurant.employeeservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import pl.restaurant.employeeservice.business.service.RestaurantServiceClient;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountClient;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "app.keycloak.client-secret=test",
        "eureka.client.enabled=false",
        "spring.cloud.service-registry.auto-registration.enabled=false"
})
class AdministratorAccessTest extends PostgresTest {
    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @MockitoBean
    private RestaurantServiceClient restaurants;

    @MockitoBean
    private KeycloakAccountClient accounts;

    @AfterEach
    void clear() {
        jdbc.execute("truncate employee.schedule, employee.employee, employee.address");
    }

    @Test
    void aManagerCannotMakeAnyoneAnAdministrator() throws Exception {
        Long cook = employee("COOK");

        for (MockHttpServletRequestBuilder request : new MockHttpServletRequestBuilder[]{post("/"), put("/" + cook)}) {
            mvc.perform(as("manager", request).contentType(MediaType.APPLICATION_JSON).content(employeeJson("ADMINISTRATOR")))
                    .andExpect(status().isBadRequest())
                    .andExpect(content().json("""
                            {"workstationId": "errors.workstation.administratorOnly"}"""));
        }
        assertThat(jdbc.queryForObject("select count(*) from employee.employee", Integer.class)).isEqualTo(1);
    }

    @Test
    void aManagerCannotChangeOrDismissAnAdministrator() throws Exception {
        Long administrator = employee("ADMINISTRATOR");

        mvc.perform(as("manager", put("/" + administrator)).contentType(MediaType.APPLICATION_JSON).content(employeeJson("COOK")))
                .andExpect(status().isForbidden());
        mvc.perform(as("manager", delete("/dismiss/" + administrator))).andExpect(status().isForbidden());
    }

    @Test
    void anAdministratorCanDoBoth() throws Exception {
        when(restaurants.isRestaurantExist(1L)).thenReturn(true);
        Long administrator = employee("ADMINISTRATOR");

        mvc.perform(as("admin", post("/")).contentType(MediaType.APPLICATION_JSON).content(employeeJson("ADMINISTRATOR")))
                .andExpect(status().isOk());
        mvc.perform(as("admin", delete("/dismiss/" + administrator))).andExpect(status().isOk());
    }

    @Test
    void aManagerManagesTheOtherEmployees() throws Exception {
        when(restaurants.isRestaurantExist(1L)).thenReturn(true);

        mvc.perform(as("manager", post("/")).contentType(MediaType.APPLICATION_JSON).content(employeeJson("WAITER")))
                .andExpect(status().isOk());
        mvc.perform(as("manager", delete("/dismiss/" + employee("COOK")))).andExpect(status().isOk());
    }

    private static MockHttpServletRequestBuilder as(String role, MockHttpServletRequestBuilder request) {
        return request.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_" + role)));
    }

    private Integer workstation(String code) {
        return jdbc.queryForObject("select workstation_id from employee.workstation where code = ?", Integer.class, code);
    }

    private Long employee(String workstationCode) {
        Long address = jdbc.queryForObject("""
                insert into employee.address (city, street, house_nr, flat_nr, postcode)
                values ('Kraków', 'Długa', '2', '3', '30-001') returning address_id""", Long.class);
        return jdbc.queryForObject("""
                insert into employee.employee (restaurant_id, name, surname, pesel, account_nr, phone_nr, salary, active,
                                               employment_date, workstation_id, address_id)
                values (1, 'Jan', 'Kowalski', '06222157267', '61109010140000071219812874', '123456789', 5000, true,
                        '2026-01-01', ?, ?) returning employee_id""", Long.class, workstation(workstationCode), address);
    }

    private String employeeJson(String workstationCode) {
        return """
                {"restaurantId": 1, "name": "Jan", "surname": "Kowalski", "workstationId": %d, "phoneNr": "123456789",
                 "pesel": "06222157267", "accountNr": "61109010140000071219812874", "salary": 5000, "active": true,
                 "employmentDate": "2026-01-01", "address": {"city": "Kraków", "street": "Długa", "houseNr": "2",
                 "flatNr": "3", "postcode": "30-001"}}""".formatted(workstation(workstationCode));
    }
}
