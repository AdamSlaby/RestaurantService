package pl.restaurant.mailservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

@Service
@AllArgsConstructor
public class MailSenderImpl implements MailSender {
    private JavaMailSender javaMailSender;
    private SenderPolicy senderPolicy;

    @Override
    public void sendMail(String addressee, String subject, String content, boolean isHtmlContent)
            throws MessagingException {
        MimeMessage mimeMessage = javaMailSender.createMimeMessage();
        MimeMessageHelper mimeMessageHelper = new MimeMessageHelper(mimeMessage, true);
        mimeMessageHelper.setFrom(senderPolicy.from());
        mimeMessageHelper.setTo(addressee);
        mimeMessageHelper.setSubject(subject);
        mimeMessageHelper.setText(content, isHtmlContent);
        javaMailSender.send(mimeMessage);
    }

    @Override
    public void sendMail(String addressee, String subject, String content, boolean isHtmlContent, byte[] image)
            throws MessagingException {
        MimeMessage mimeMessage = javaMailSender.createMimeMessage();
        MimeMessageHelper mimeMessageHelper = new MimeMessageHelper(mimeMessage, true);
        mimeMessageHelper.setFrom(senderPolicy.from());
        mimeMessageHelper.setTo(addressee);
        mimeMessageHelper.setSubject(subject);
        mimeMessageHelper.setText(content, isHtmlContent);
        mimeMessageHelper.addInline("restaurantIcon",  new ByteArrayResource(image){
            @Override
            public String getFilename() {
                return "restaurantIcon.jpg";
            }
        });
        javaMailSender.send(mimeMessage);
    }
}
