package pl.restaurant.mailservice.business.service;

import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.Queue;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;

import jakarta.mail.MessagingException;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;

@Service
@AllArgsConstructor
@Slf4j
public class RabbitmqListenerImpl implements RabbitmqListener{
    private MailSender mailSender;

    @RabbitListener(queuesToDeclare = @Queue("reservation"))
    @Override
    public void receiveReservationMessage(ReservationEmailInfo info) {
        try {
            InputStream stream = new ClassPathResource("static/restaurantIcon.jpg").getInputStream();
            mailSender.sendMail(info.getEmail(), MailSenderImpl.RESERVATION_CONFIRMATION,
                    MailSenderImpl.getContentForReservationConfirmation(info), true, stream.readAllBytes());
        } catch (MessagingException | IOException ex) {
            log.warn("Reservation confirmation {} could not be sent ({})", info.getId(), ex.getClass().getName());
        }
    }

    @RabbitListener(queuesToDeclare = @Queue("order"))
    @Override
    public void receiveOrderMessage(OrderEmailInfo info) {
        try {
            InputStream stream = new ClassPathResource("static/restaurantIcon.jpg").getInputStream();
            mailSender.sendMail(info.getEmail(), MailSenderImpl.ORDER_CONFIRMATION,
                    MailSenderImpl.getContentForOrderConfirmation(info), true, stream.readAllBytes());
        } catch (MessagingException | IOException ex) {
            log.warn("Order confirmation {} could not be sent ({})", info.getId(), ex.getClass().getName());
        }
    }
}
