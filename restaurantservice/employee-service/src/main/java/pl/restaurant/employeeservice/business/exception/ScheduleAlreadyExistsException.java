package pl.restaurant.employeeservice.business.exception;

public class ScheduleAlreadyExistsException extends RuntimeException {
    public ScheduleAlreadyExistsException() {
        super("errors.schedule.taken");
    }
}
