package pl.restaurant.mailservice.business.service;

import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;

public interface ConfirmationContent {
    String ofReservation(ReservationEmailInfo reservation);

    String ofOrder(OrderEmailInfo order);
}
