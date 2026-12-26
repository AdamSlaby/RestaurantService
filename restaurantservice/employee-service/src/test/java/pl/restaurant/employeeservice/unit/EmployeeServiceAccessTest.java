package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.function.Executable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.security.access.AccessDeniedException;
import pl.restaurant.dictionary.Language;
import pl.restaurant.employeeservice.api.request.Employee;
import pl.restaurant.employeeservice.api.request.EmployeeFilters;
import pl.restaurant.employeeservice.api.request.Schedule;
import pl.restaurant.employeeservice.api.response.ScheduleInfo;
import pl.restaurant.employeeservice.business.service.AdministratorAccess;
import pl.restaurant.employeeservice.business.service.EmployeeServiceImpl;
import pl.restaurant.employeeservice.business.service.RestaurantServiceClient;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountClient;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.ScheduleEntity;
import pl.restaurant.employeeservice.data.repository.AddressRepo;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.ScheduleRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.BusinessTime;

import java.util.Optional;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Named.named;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EmployeeServiceAccessTest {
    private static final Long OWN = 3L;
    private static final Long OTHER = 4L;
    private static final RestaurantAccess ACCESS = mock(RestaurantAccess.class);
    private static final EmployeeRepo EMPLOYEES = mock(EmployeeRepo.class);
    private static final ScheduleRepo SCHEDULES = mock(ScheduleRepo.class);
    private static final EmployeeServiceImpl SERVICE = new EmployeeServiceImpl(EMPLOYEES, SCHEDULES,
            mock(RestaurantServiceClient.class), mock(AddressRepo.class), mock(WorkstationRepo.class),
            mock(KeycloakAccountClient.class), mock(BusinessTime.class), () -> 10, () -> Language.PL, ACCESS,
            mock(AdministratorAccess.class));

    @BeforeEach
    void theCallerMaySeeOnlyTheirOwnRestaurant() {
        doThrow(new AccessDeniedException("other")).when(ACCESS).check(OTHER);
        doThrow(new AccessDeniedException("all")).when(ACCESS).check(null);
        EmployeeEntity another = EmployeeEntity.builder().restaurantId(OTHER).build();
        when(EMPLOYEES.findById(1L)).thenReturn(Optional.of(another));
        when(EMPLOYEES.findById(2L)).thenReturn(Optional.of(EmployeeEntity.builder().restaurantId(OWN).build()));
        when(SCHEDULES.findById(1L)).thenReturn(Optional.of(ScheduleEntity.builder().employee(another).build()));
        when(SCHEDULES.getRestaurantId(1L)).thenReturn(Optional.of(OTHER));
    }

    static Stream<Arguments> callsForAnotherRestaurant() {
        return Stream.of(
                refused("the employees of another restaurant", () -> SERVICE.getEmployees(EmployeeFilters.builder().restaurantId(OTHER).build())),
                refused("the employees of all restaurants", () -> SERVICE.getEmployees(new EmployeeFilters())),
                refused("the details", () -> SERVICE.getEmployeeInfo(1L)),
                refused("a new employee", () -> SERVICE.addEmployee(employeeOf(OTHER))),
                refused("a change of another restaurant's employee", () -> SERVICE.updateEmployee(employeeOf(OWN), 1L)),
                refused("a change that names another restaurant", () -> SERVICE.updateEmployee(employeeOf(OTHER), 2L)),
                refused("a dismissal", () -> SERVICE.dismissEmployee(1L)),
                refused("a new shift", () -> SERVICE.addScheduleForEmployee(shiftOf(1L))),
                refused("a change of a shift", () -> SERVICE.updateEmployeeSchedule(new ScheduleInfo(1L, null, null))),
                refused("a removal of a shift", () -> SERVICE.removeEmployeeSchedule(1L))
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("callsForAnotherRestaurant")
    void aCallForAnotherRestaurantIsRefusedBeforeAnythingIsDone(Executable call) {
        assertThrows(AccessDeniedException.class, call);

        verify(EMPLOYEES, never()).save(any());
        verify(SCHEDULES, never()).save(any());
        verify(SCHEDULES, never()).deleteById(any());
    }

    private static Arguments refused(String name, Executable call) {
        return Arguments.of(named(name, call));
    }

    private static Employee employeeOf(Long restaurantId) {
        return Employee.builder().restaurantId(restaurantId).build();
    }

    private static Schedule shiftOf(Long employeeId) {
        Schedule schedule = new Schedule();
        schedule.setEmployeeId(employeeId);
        return schedule;
    }
}
