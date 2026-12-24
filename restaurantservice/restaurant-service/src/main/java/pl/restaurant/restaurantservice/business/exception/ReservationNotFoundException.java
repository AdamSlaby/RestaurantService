package pl.restaurant.restaurantservice.business.exception;

public class ReservationNotFoundException extends RuntimeException {
    public ReservationNotFoundException() {
        super("errors.reservation.notFound");
    }
}
