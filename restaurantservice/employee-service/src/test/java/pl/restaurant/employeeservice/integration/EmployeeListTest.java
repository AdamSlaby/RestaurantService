package pl.restaurant.employeeservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.employeeservice.api.request.EmployeeFilters;
import pl.restaurant.employeeservice.api.request.SortDirection;
import pl.restaurant.employeeservice.api.request.SortEvent;
import pl.restaurant.employeeservice.api.response.EmployeeShortInfo;
import pl.restaurant.employeeservice.business.service.EmployeeService;
import pl.restaurant.employeeservice.data.entity.AddressEntity;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class EmployeeListTest extends PostgresTest {
    private static final int EMPLOYEES = 18;

    @Autowired
    private EmployeeService employeeService;

    @Autowired
    private EmployeeRepo employeeRepo;

    @Autowired
    private WorkstationRepo workstationRepo;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    private List<Long> newestFirst;

    @BeforeEach
    void addCooksOfOneSurname() {
        WorkstationEntity cook = workstationRepo.findAll().stream()
                .filter(workstation -> workstation.getCode().equals("COOK")).findFirst().orElseThrow();
        newestFirst = IntStream.range(0, EMPLOYEES).mapToObj(i -> savedEmployee(cook)).toList().reversed();
    }

    @AfterEach
    void clear() {
        employeeRepo.deleteAll();
    }

    @Test
    void theNewestEmployeesComeFirst() {
        assertThat(idsOnBothPages(null)).isEqualTo(newestFirst);
    }

    @Test
    void aSortTurnedOffGivesTheNewestEmployeesFirst() {
        assertThat(idsOnBothPages(new SortEvent("surname", SortDirection.EMPTY))).isEqualTo(newestFirst);
    }

    @Test
    void employeesOfTheSameSurnameComeNewestFirst() {
        assertThat(idsOnBothPages(new SortEvent("surname", SortDirection.ASC))).isEqualTo(newestFirst);
    }

    @Test
    void employeesOfTheSameWorkstationComeNewestFirst() {
        assertThat(idsOnBothPages(new SortEvent("workstation", SortDirection.DESC))).isEqualTo(newestFirst);
    }

    private List<Long> idsOnBothPages(SortEvent sort) {
        return Stream.of(0, 1)
                .flatMap(page -> employeeService.getEmployees(EmployeeFilters.builder().restaurantId(1L).sortEvent(sort)
                        .pageNr(page).build()).getEmployees().stream())
                .map(EmployeeShortInfo::getId)
                .toList();
    }

    private Long savedEmployee(WorkstationEntity workstation) {
        return employeeRepo.save(EmployeeEntity.builder().restaurantId(1L).name("Jan").surname("Kowalski")
                .pesel("06222157267").phoneNr("123456789").accountNr("61109010140000071219812874")
                .salary(BigDecimal.valueOf(5000)).active(true).employmentDate(LocalDate.of(2026, 1, 1))
                .workstation(workstation)
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3")
                        .postcode("30-001").build())
                .build()).getEmployeeId();
    }
}
