package pl.restaurant.restaurantservice.business.exception;

public class CannotDeleteReservationException extends RuntimeException {
    public CannotDeleteReservationException() {
        super("errors.reservation.notDeletable");
    }
}
