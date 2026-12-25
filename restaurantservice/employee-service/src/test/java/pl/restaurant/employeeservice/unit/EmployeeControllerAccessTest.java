package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.function.Executable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.security.access.AccessDeniedException;
import pl.restaurant.employeeservice.api.controller.EmployeeController;
import pl.restaurant.employeeservice.api.request.Employee;
import pl.restaurant.employeeservice.api.request.EmployeeFilters;
import pl.restaurant.employeeservice.api.request.Schedule;
import pl.restaurant.employeeservice.api.response.ScheduleInfo;
import pl.restaurant.employeeservice.business.service.AdministratorAccess;
import pl.restaurant.employeeservice.business.service.EmployeeService;
import pl.restaurant.security.RestaurantAccess;

import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Named.named;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class EmployeeControllerAccessTest {
    private static final Long OWN = 3L;
    private static final Long OTHER = 4L;
    private static final RestaurantAccess ACCESS = mock(RestaurantAccess.class);
    private static final EmployeeService EMPLOYEES = mock(EmployeeService.class);
    private static final EmployeeController CONTROLLER = new EmployeeController(EMPLOYEES, ACCESS,
            mock(AdministratorAccess.class));

    @BeforeEach
    void theCallerMaySeeOnlyTheirOwnRestaurant() {
        doThrow(new AccessDeniedException("other")).when(ACCESS).check(OTHER);
        doThrow(new AccessDeniedException("all")).when(ACCESS).check(null);
        when(EMPLOYEES.getRestaurantId(1L)).thenReturn(OTHER);
        when(EMPLOYEES.getRestaurantId(2L)).thenReturn(OWN);
        when(EMPLOYEES.getRestaurantIdOfSchedule(1L)).thenReturn(OTHER);
    }

    static Stream<Arguments> callsForAnotherRestaurant() {
        return Stream.of(
                refused("the employees of another restaurant", () -> CONTROLLER.getEmployees(EmployeeFilters.builder().restaurantId(OTHER).build())),
                refused("the employees of all restaurants", () -> CONTROLLER.getEmployees(new EmployeeFilters())),
                refused("the details", () -> CONTROLLER.getEmployeeInfo(1L)),
                refused("a new employee", () -> CONTROLLER.addEmployee(employeeOf(OTHER))),
                refused("a change of another restaurant's employee", () -> CONTROLLER.updateEmployee(employeeOf(OWN), 1L)),
                refused("a change that names another restaurant", () -> CONTROLLER.updateEmployee(employeeOf(OTHER), 2L)),
                refused("a dismissal", () -> CONTROLLER.dismissEmployee(1L)),
                refused("a new shift", () -> CONTROLLER.addScheduleForEmployee(shiftOf(1L))),
                refused("a change of a shift", () -> CONTROLLER.updateEmployeeSchedule(new ScheduleInfo(1L, null, null))),
                refused("a removal of a shift", () -> CONTROLLER.removeEmployeeSchedule(1L))
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("callsForAnotherRestaurant")
    void aCallForAnotherRestaurantIsRefusedBeforeAnythingIsDone(Executable call) {
        assertThrows(AccessDeniedException.class, call);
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
