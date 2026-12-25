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
    private static final String RESERVATION_CONFIRMATION = "Potwierdzenie dokonania rezerwacji";
    private static final String ORDER_CONFIRMATION = "Dziękujemy za zamówienie w Restaurant";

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
        mailSender.sendMail(info.email(), RESERVATION_CONFIRMATION,
                content.ofReservation(info), true, logo.getContentAsByteArray());
    }

    @RabbitListener(queuesToDeclare = @Queue("${app.messaging.order-queue}"))
    @Override
    public void receiveOrderMessage(OrderEmailInfo info) throws MessagingException, IOException {
        mailSender.sendMail(info.email(), ORDER_CONFIRMATION,
                content.ofOrder(info), true, logo.getContentAsByteArray());
    }
}
