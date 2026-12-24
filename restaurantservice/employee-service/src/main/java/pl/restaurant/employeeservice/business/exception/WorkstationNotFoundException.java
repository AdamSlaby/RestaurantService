package pl.restaurant.employeeservice.business.exception;

public class WorkstationNotFoundException extends RuntimeException {
    public WorkstationNotFoundException() {
        super("errors.workstation.notFound");
    }
}
