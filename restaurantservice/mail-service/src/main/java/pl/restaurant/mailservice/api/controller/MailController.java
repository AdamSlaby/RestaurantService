package pl.restaurant.mailservice.api.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import pl.restaurant.mailservice.api.request.MailInfo;
import pl.restaurant.mailservice.business.exception.CannotSendMailException;
import pl.restaurant.mailservice.business.service.MailSender;
import pl.restaurant.mailservice.business.service.SenderPolicy;

import jakarta.mail.MessagingException;
import jakarta.validation.Valid;

@RestController
public class MailController {

    private final MailSender mailSender;
    private final SenderPolicy senderPolicy;

    public MailController(MailSender mailSender, SenderPolicy senderPolicy) {
        this.mailSender = mailSender;
        this.senderPolicy = senderPolicy;
    }

    @PostMapping("/")
    public void sendMail(@RequestBody @Valid MailInfo mailInfo) {
        StringBuilder builder = new StringBuilder(mailInfo.content());
        builder.append("\nImię wysyłającego maila: ").append(mailInfo.name());
        builder.append("\nEmail nadawcy: ").append(mailInfo.email());
        builder.append("\nNumer telefonu nadawcy: ").append(mailInfo.phoneNumber());
        try {
            mailSender.sendMail(senderPolicy.restaurantAddress(), mailInfo.subject(), builder.toString(), false);
        } catch (MessagingException ex) {
            throw new CannotSendMailException(ex);
        }
    }
}
