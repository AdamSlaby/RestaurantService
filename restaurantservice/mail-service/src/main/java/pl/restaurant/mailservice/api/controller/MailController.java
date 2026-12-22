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
        StringBuilder builder = new StringBuilder(mailInfo.getContent());
        builder.append("\nImię wysyłającego maila: ").append(mailInfo.getName());
        builder.append("\nEmail nadawcy: ").append(mailInfo.getEmail());
        builder.append("\nNumer telefonu nadawcy: ").append(mailInfo.getPhoneNumber());
        try {
            mailSender.sendMail(senderPolicy.restaurantAddress(), mailInfo.getSubject(), builder.toString(), false);
        } catch (MessagingException ex) {
            throw new CannotSendMailException(ex);
        }
    }
}
