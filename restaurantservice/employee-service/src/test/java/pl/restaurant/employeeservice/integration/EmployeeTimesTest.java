package pl.restaurant.employeeservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.employeeservice.api.mapper.AddressMapper;
import pl.restaurant.employeeservice.api.mapper.EmployeeMapper;
import pl.restaurant.employeeservice.api.request.Address;
import pl.restaurant.employeeservice.api.request.Employee;
import pl.restaurant.employeeservice.api.response.RestaurantShortInfo;
import pl.restaurant.employeeservice.api.response.ScheduleInfo;
import pl.restaurant.employeeservice.business.service.AdministratorAccess;
import pl.restaurant.employeeservice.business.service.EmployeeService;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountClient;
import pl.restaurant.employeeservice.business.service.RestaurantServiceClient;
import pl.restaurant.employeeservice.config.MutableClock;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.ScheduleEntity;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.ScheduleRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
@Import(EmployeeTimesTest.ClockConfiguration.class)
public class EmployeeTimesTest extends PostgresTest {

    @TestConfiguration
    static class ClockConfiguration {
        @Bean
        MutableClock clock() {
            return new MutableClock(Instant.parse("2026-12-18T12:00:00Z"));
        }
    }

    @Autowired
    private MutableClock clock;

    @Autowired
    private EmployeeService employeeService;

    @Autowired
    private EmployeeRepo employeeRepo;

    @Autowired
    private ScheduleRepo scheduleRepo;

    @Autowired
    private WorkstationRepo workstationRepo;

    @MockitoBean
    private KeycloakAccountClient keycloakAccountClient;

    @MockitoBean
    private RestaurantServiceClient restaurantClient;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @MockitoBean
    private AdministratorAccess administratorAccess;

    @AfterEach
    void clear() {
        scheduleRepo.deleteAll();
        employeeRepo.deleteAll();
    }

    @ParameterizedTest(name = "at {0} the shift list starts after {1} 01:mm and holds {2}")
    @CsvSource({
            "2026-12-18T23:30:00Z, 2026-12-18, 2026-12-19",
            "2026-07-14T22:30:00Z, 2026-07-14, 2026-07-15"
    })
    void theShiftListStartsOnTheRestaurantsDay(String now, String yesterday, String today) {
        EmployeeEntity employee = cook();
        shift(employee, LocalDateTime.parse(yesterday + "T22:00:00"));
        shift(employee, LocalDateTime.parse(today + "T01:00:00"));
        shift(employee, LocalDateTime.parse(today + "T08:00:00"));
        when(restaurantClient.getRestaurantShortInfo(any(Long.class)))
                .thenReturn(new RestaurantShortInfo(1L, "Kraków", "Długa"));
        clock.set(Instant.parse(now));

        List<ScheduleInfo> shifts = employeeService.getEmployeeInfo(employee.getEmployeeId()).getSchedulesInfo();

        assertThat(shifts).extracting(ScheduleInfo::getStartShift)
                .containsExactly(LocalDateTime.parse(today + "T08:00:00"));
    }

    @ParameterizedTest(name = "dismissed at {0} on {1}")
    @CsvSource({
            "2026-12-18T22:59:59Z, 2026-12-18",
            "2026-12-18T23:00:00Z, 2026-12-19",
            "2026-07-14T22:00:00Z, 2026-07-15"
    })
    void aDismissalIsDatedOnTheRestaurantsDay(String now, String day) {
        EmployeeEntity employee = cook();
        clock.set(Instant.parse(now));

        employeeService.dismissEmployee(employee.getEmployeeId());

        assertThat(employeeRepo.findById(employee.getEmployeeId()).orElseThrow().getDismissalDate())
                .isEqualTo(LocalDate.parse(day));
    }

    private EmployeeEntity cook() {
        WorkstationEntity workstation = seededWorkstation("COOK");
        Employee employee = Employee.builder()
                .restaurantId(1L).name("Marek").surname("Kowalski").phoneNr("300 300 300")
                .pesel("06222157267").accountNr("72109024025463152737292491").salary(BigDecimal.valueOf(3000))
                .active(true).employmentDate(LocalDate.parse("2026-01-01"))
                .address(new Address("Kraków", "Długa", "2", "3", "30-001"))
                .workstationId(workstation.getWorkstationId())
                .build();
        return employeeRepo.save(EmployeeMapper.mapObjectToData(employee,
                AddressMapper.mapObjectToData(employee.getAddress()), workstation));
    }

    private void shift(EmployeeEntity employee, LocalDateTime start) {
        scheduleRepo.save(ScheduleEntity.builder().employee(employee).startShift(start).endShift(start.plusHours(8))
                .build());
    }

    private WorkstationEntity seededWorkstation(String code) {
        return workstationRepo.findAll().stream()
                .filter(workstation -> workstation.getCode().equals(code))
                .findFirst().orElseThrow();
    }
}
