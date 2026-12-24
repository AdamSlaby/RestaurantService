package pl.restaurant.restaurantservice.business.exception;

public class ReservationSlotNotOfferedException extends RuntimeException {
    public ReservationSlotNotOfferedException() {
        super("errors.reservation.notOffered");
    }
}
