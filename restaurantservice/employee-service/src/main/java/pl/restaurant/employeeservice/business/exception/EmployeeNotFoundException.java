package pl.restaurant.employeeservice.business.exception;


public class EmployeeNotFoundException extends RuntimeException {
    public EmployeeNotFoundException() {
        super("errors.employee.notFound");
    }
}
