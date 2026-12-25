package pl.restaurant.employeeservice.business.service;

import pl.restaurant.employeeservice.api.response.OwnProfile;
import pl.restaurant.security.Role;
import pl.restaurant.employeeservice.api.request.*;
import pl.restaurant.employeeservice.api.response.EmployeeInfo;
import pl.restaurant.employeeservice.api.response.EmployeeListView;
import pl.restaurant.employeeservice.api.response.ScheduleInfo;


public interface EmployeeService {
    EmployeeListView getEmployees(EmployeeFilters filter);

    EmployeeInfo getEmployeeInfo(Long employeeId);

    ScheduleInfo addScheduleForEmployee(Schedule schedule);

    Credentials addEmployee(Employee employee);

    ScheduleInfo updateEmployeeSchedule(ScheduleInfo scheduleInfo);

    Credentials updateEmployee(Employee employee, Long employeeId);

    void dismissEmployee(Long employeeId);

    void removeEmployeeSchedule(Long scheduleId);

    boolean isAdminEmployeeExist(Long employeeId);

    String getEmployeeFullName(Long employeeId);

    Long getRestaurantId(Long employeeId);

    Long getRestaurantIdOfSchedule(Long scheduleId);

    Long getOwnRestaurantId(String username);

    OwnProfile getOwnProfile(String username, Role role);
}
