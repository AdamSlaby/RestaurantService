package pl.restaurant.mailservice.business.service;

import org.springframework.amqp.rabbit.annotation.Queue;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;

import jakarta.mail.MessagingException;
import java.io.IOException;

@Service
public class RabbitmqListenerImpl implements RabbitmqListener {
    private final MailSender mailSender;
    private final ConfirmationContent content;
    private final Resource logo;

    public RabbitmqListenerImpl(MailSender mailSender, ConfirmationContent content,
                                @Value("classpath:static/restaurantIcon.jpg") Resource logo) {
        this.mailSender = mailSender;
        this.content = content;
        this.logo = logo;
    }

    @RabbitListener(queuesToDeclare = @Queue("${app.messaging.reservation-queue}"))
    @Override
    public void receiveReservationMessage(ReservationEmailInfo info) throws MessagingException, IOException {
        send(info.email(), content.ofReservation(info));
    }

    @RabbitListener(queuesToDeclare = @Queue("${app.messaging.order-queue}"))
    @Override
    public void receiveOrderMessage(OrderEmailInfo info) throws MessagingException, IOException {
        send(info.email(), content.ofOrder(info));
    }

    private void send(String addressee, Confirmation confirmation) throws MessagingException, IOException {
        mailSender.sendMail(addressee, confirmation.subject(), confirmation.content(), true, logo.getContentAsByteArray());
    }
}
