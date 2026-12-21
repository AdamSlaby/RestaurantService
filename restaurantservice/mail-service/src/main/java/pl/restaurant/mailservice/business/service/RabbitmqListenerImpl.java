package pl.restaurant.mailservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.amqp.rabbit.annotation.Queue;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;

import jakarta.mail.MessagingException;
import java.io.IOException;
import java.io.InputStream;

@Service
@AllArgsConstructor
public class RabbitmqListenerImpl implements RabbitmqListener {
    private MailSender mailSender;

    @RabbitListener(queuesToDeclare = @Queue("${app.messaging.reservation-queue}"))
    @Override
    public void receiveReservationMessage(ReservationEmailInfo info) throws MessagingException, IOException {
        InputStream stream = new ClassPathResource("static/restaurantIcon.jpg").getInputStream();
        mailSender.sendMail(info.getEmail(), MailSenderImpl.RESERVATION_CONFIRMATION,
                MailSenderImpl.getContentForReservationConfirmation(info), true, stream.readAllBytes());
    }

    @RabbitListener(queuesToDeclare = @Queue("${app.messaging.order-queue}"))
    @Override
    public void receiveOrderMessage(OrderEmailInfo info) throws MessagingException, IOException {
        InputStream stream = new ClassPathResource("static/restaurantIcon.jpg").getInputStream();
        mailSender.sendMail(info.getEmail(), MailSenderImpl.ORDER_CONFIRMATION,
                MailSenderImpl.getContentForOrderConfirmation(info), true, stream.readAllBytes());
    }
}
