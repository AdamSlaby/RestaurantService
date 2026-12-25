package pl.restaurant.employeeservice.api.controller;

import lombok.AllArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.StandardClaimNames;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;
import pl.restaurant.employeeservice.api.request.*;
import pl.restaurant.employeeservice.api.response.EmployeeInfo;
import pl.restaurant.employeeservice.api.response.EmployeeListView;
import pl.restaurant.employeeservice.api.response.OwnProfile;
import pl.restaurant.employeeservice.api.response.ScheduleInfo;
import pl.restaurant.employeeservice.business.service.AdministratorAccess;
import pl.restaurant.employeeservice.business.service.EmployeeService;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.security.Role;

import jakarta.validation.Valid;

import java.util.stream.Stream;

@RestController
@AllArgsConstructor
public class EmployeeController {
    private EmployeeService employeeService;
    private RestaurantAccess restaurantAccess;
    private AdministratorAccess administratorAccess;

    @PostMapping("/list")
    public EmployeeListView getEmployees(@RequestBody @Valid EmployeeFilters filter) {
        restaurantAccess.check(filter.getRestaurantId());
        return employeeService.getEmployees(filter);
    }

    @GetMapping("/info/{id}")
    public EmployeeInfo getEmployeeInfo(@PathVariable("id") Long employeeId) {
        restaurantAccess.check(employeeService.getRestaurantId(employeeId));
        return employeeService.getEmployeeInfo(employeeId);
    }

    @GetMapping("/exist/{id}")
    public boolean isAdminEmployeeExist(@PathVariable("id") Long employeeId) {
        return employeeService.isAdminEmployeeExist(employeeId);
    }

    @GetMapping("/name/{id}")
    public String getEmployeeFullName(@PathVariable("id") Long employeeId) {
        return employeeService.getEmployeeFullName(employeeId);
    }

    @GetMapping("/own/restaurant")
    public Long getOwnRestaurantId(Authentication caller) {
        return employeeService.getOwnRestaurantId(username(caller));
    }

    @GetMapping("/own/profile")
    public OwnProfile getOwnProfile(Authentication caller) {
        return employeeService.getOwnProfile(username(caller), role(caller));
    }

    @PostMapping("/schedule/new")
    public ScheduleInfo addScheduleForEmployee(@RequestBody @Valid Schedule schedule) {
        restaurantAccess.check(employeeService.getRestaurantId(schedule.getEmployeeId()));
        return employeeService.addScheduleForEmployee(schedule);
    }

    @PostMapping()
    public Credentials addEmployee(@RequestBody @Valid Employee employee) {
        restaurantAccess.check(employee.getRestaurantId());
        administratorAccess.checkWorkstation(employee.getWorkstationId());
        return employeeService.addEmployee(employee);
    }

    @PutMapping("/schedule")
    public ScheduleInfo updateEmployeeSchedule(@RequestBody @Valid ScheduleInfo scheduleInfo) {
        restaurantAccess.check(employeeService.getRestaurantIdOfSchedule(scheduleInfo.getId()));
        return employeeService.updateEmployeeSchedule(scheduleInfo);
    }

    @PutMapping("/{id}")
    public Credentials updateEmployee(@RequestBody @Valid Employee employee,
                                      @PathVariable("id") Long employeeId) {
        restaurantAccess.check(employeeService.getRestaurantId(employeeId));
        restaurantAccess.check(employee.getRestaurantId());
        administratorAccess.checkEmployee(employeeId);
        administratorAccess.checkWorkstation(employee.getWorkstationId());
        return employeeService.updateEmployee(employee, employeeId);
    }

    @DeleteMapping("/dismiss/{id}")
    public void dismissEmployee(@PathVariable("id") Long employeeId) {
        restaurantAccess.check(employeeService.getRestaurantId(employeeId));
        administratorAccess.checkEmployee(employeeId);
        employeeService.dismissEmployee(employeeId);
    }

    @DeleteMapping("/schedule/{id}")
    public void removeEmployeeSchedule(@PathVariable("id") Long scheduleId) {
        restaurantAccess.check(employeeService.getRestaurantIdOfSchedule(scheduleId));
        employeeService.removeEmployeeSchedule(scheduleId);
    }

    private static String username(Authentication caller) {
        return caller instanceof JwtAuthenticationToken token
                ? token.getToken().getClaimAsString(StandardClaimNames.PREFERRED_USERNAME)
                : caller.getName();
    }

    private static Role role(Authentication caller) {
        return Stream.of(Role.ADMIN, Role.MANAGER, Role.WAITER)
                .filter(role -> role.isHeldBy(caller))
                .findFirst().orElseThrow();
    }
}
