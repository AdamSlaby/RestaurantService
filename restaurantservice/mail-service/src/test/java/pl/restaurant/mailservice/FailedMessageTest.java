package pl.restaurant.mailservice;

import org.junit.jupiter.api.Test;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.mail.MailSendException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.rabbitmq.RabbitMQContainer;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;
import pl.restaurant.mailservice.business.service.MailSender;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

@SpringBootTest(properties = {"spring.rabbitmq.listener.simple.auto-startup=true",
        "spring.rabbitmq.listener.simple.retry.initial-interval=10ms"})
@ActiveProfiles("test")
class FailedMessageTest {
    @Autowired
    private RabbitTemplate rabbitTemplate;

    @MockitoBean
    private MailSender mailSender;

    @Test
    void aMessageThatKeepsFailingIsTriedThreeTimesAndThenKeptInItsFailedQueue() throws Exception {
        doThrow(new MailSendException("Mail server down")).when(mailSender)
                .sendMail(anyString(), anyString(), anyString(), anyBoolean(), any(byte[].class));

        rabbitTemplate.convertAndSend("reservation", reservation());
        Message failed = rabbitTemplate.receive("failed.reservation", 10_000);
        Thread.sleep(300);

        assertThat(failed).isNotNull();
        assertThat(new String(failed.getBody(), StandardCharsets.UTF_8)).contains("\"id\":7");
        assertThat(failed.getMessageProperties().getHeaders())
                .containsEntry("x-original-routingKey", "reservation")
                .doesNotContainKey("x-exception-stacktrace");
        verify(mailSender, times(3)).sendMail(anyString(), anyString(), anyString(), anyBoolean(), any(byte[].class));
        assertThat(rabbitTemplate.receive("reservation")).isNull();
    }

    private static ReservationEmailInfo reservation() {
        return ReservationEmailInfo.builder().id(7L).restaurantInfo("Kraków ul. Długa").tableIds(List.of(3L)).name("Jan")
                .surname("Kowalski").email("jan@example.com").phoneNr("600700800")
                .fromHour(LocalDateTime.of(2026, 12, 24, 18, 0)).toHour(LocalDateTime.of(2026, 12, 24, 20, 0)).build();
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class Broker {
        @Bean
        @ServiceConnection
        RabbitMQContainer rabbit() {
            return new RabbitMQContainer("rabbitmq:4-management");
        }
    }
}
