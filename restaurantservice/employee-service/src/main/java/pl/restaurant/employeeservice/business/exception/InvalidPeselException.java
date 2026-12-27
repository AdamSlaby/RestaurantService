package pl.restaurant.employeeservice.business.exception;

public class InvalidPeselException extends RuntimeException {
    public InvalidPeselException() {
        super("errors.employee.peselInvalid");
    }
}
