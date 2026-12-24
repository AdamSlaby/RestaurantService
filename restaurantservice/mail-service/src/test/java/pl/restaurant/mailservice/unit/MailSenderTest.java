package pl.restaurant.mailservice.unit;

import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.javamail.JavaMailSender;
import pl.restaurant.mailservice.api.request.Address;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.RestaurantShortInfo;
import pl.restaurant.mailservice.business.service.MailSenderImpl;
import pl.restaurant.mailservice.business.service.SenderPolicy;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MailSenderTest {
    private static final String SENDER = "Restaurant <noreply@example.com>";

    private final JavaMailSender javaMailSender = mock(JavaMailSender.class);
    private final SenderPolicy senderPolicy = new SenderPolicy() {
        @Override
        public String from() {
            return SENDER;
        }

        @Override
        public String restaurantAddress() {
            return "restaurant@example.com";
        }
    };
    private final MailSenderImpl mailSender = new MailSenderImpl(javaMailSender, senderPolicy);

    @BeforeEach
    void setUp() {
        when(javaMailSender.createMimeMessage()).thenReturn(new MimeMessage((Session) null));
    }

    @Test
    void mailIsSentFromTheConfiguredSender() throws Exception {
        mailSender.sendMail("guest@example.com", "Subject", "Content", false);

        assertThat(sentMessage().getFrom()).containsExactly(new InternetAddress(SENDER));
    }

    @Test
    void mailWithImageIsSentFromTheConfiguredSender() throws Exception {
        mailSender.sendMail("guest@example.com", "Subject", "<p>Content</p>", true, new byte[]{1, 2, 3});

        assertThat(sentMessage().getFrom()).containsExactly(new InternetAddress(SENDER));
    }

    @ParameterizedTest(name = "{0} is written as {1}")
    @CsvSource({"CASH, Gotówka", "CARD, Karta", "PAYPAL, PayPal", "PAYU, PayU", "Karta, Karta"})
    void theOrderMailNamesThePaymentMethodInPolish(String paymentMethod, String text) {
        OrderEmailInfo order = OrderEmailInfo.builder().restaurantInfo(new RestaurantShortInfo())
                .address(new Address()).orders(List.of()).price(BigDecimal.TEN).paymentMethod(paymentMethod).build();

        String content = MailSenderImpl.getContentForOrderConfirmation(order);

        assertThat(content).contains("Sposób płatności: " + text + " ");
    }

    private MimeMessage sentMessage() {
        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(javaMailSender).send(captor.capture());
        return captor.getValue();
    }
}
