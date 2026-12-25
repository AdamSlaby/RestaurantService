package pl.restaurant.employeeservice.business.service;

public interface AdministratorAccess {
    void checkWorkstation(Integer workstationId);

    void checkEmployee(Long employeeId);
}
