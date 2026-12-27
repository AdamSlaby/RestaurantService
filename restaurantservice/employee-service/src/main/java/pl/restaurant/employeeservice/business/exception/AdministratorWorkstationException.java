package pl.restaurant.employeeservice.business.exception;

public class AdministratorWorkstationException extends RuntimeException {
    public AdministratorWorkstationException() {
        super("errors.workstation.administratorOnly");
    }
}
