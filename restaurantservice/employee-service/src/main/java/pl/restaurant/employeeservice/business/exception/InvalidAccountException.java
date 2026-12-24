package pl.restaurant.employeeservice.business.exception;

public class InvalidAccountException extends RuntimeException {
    public InvalidAccountException() {
        super("errors.employee.accountNrInvalid");
    }
}
