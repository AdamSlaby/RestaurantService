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
    private final Resource logo;

    public RabbitmqListenerImpl(MailSender mailSender, @Value("classpath:static/restaurantIcon.jpg") Resource logo) {
        this.mailSender = mailSender;
        this.logo = logo;
    }

    @RabbitListener(queuesToDeclare = @Queue("${app.messaging.reservation-queue}"))
    @Override
    public void receiveReservationMessage(ReservationEmailInfo info) throws MessagingException, IOException {
        mailSender.sendMail(info.getEmail(), MailSenderImpl.RESERVATION_CONFIRMATION,
                MailSenderImpl.getContentForReservationConfirmation(info), true, logo.getContentAsByteArray());
    }

    @RabbitListener(queuesToDeclare = @Queue("${app.messaging.order-queue}"))
    @Override
    public void receiveOrderMessage(OrderEmailInfo info) throws MessagingException, IOException {
        mailSender.sendMail(info.getEmail(), MailSenderImpl.ORDER_CONFIRMATION,
                MailSenderImpl.getContentForOrderConfirmation(info), true, logo.getContentAsByteArray());
    }
}
