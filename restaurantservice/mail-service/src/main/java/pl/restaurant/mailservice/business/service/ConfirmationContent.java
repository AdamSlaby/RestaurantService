package pl.restaurant.mailservice.business.service;

import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;

public interface ConfirmationContent {
    Confirmation ofReservation(ReservationEmailInfo reservation);

    Confirmation ofOrder(OrderEmailInfo order);
}
