package pl.restaurant.mailservice.business.service;

import jakarta.mail.MessagingException;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;

import java.io.IOException;

public interface RabbitmqListener {
    void receiveReservationMessage(ReservationEmailInfo info) throws MessagingException, IOException;

    void receiveOrderMessage(OrderEmailInfo info) throws MessagingException, IOException;
}
