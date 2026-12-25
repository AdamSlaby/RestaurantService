package pl.restaurant.mailservice.business.service;

import jakarta.mail.MessagingException;

public interface MailSender {
    void sendMail(String addressee, String subject, String content, boolean isHtmlContent,  byte[] image)
            throws MessagingException;

    void sendMail(String addressee, String subject, String content, boolean isHtmlContent) throws MessagingException;
}
