package pl.restaurant.logging.boundary;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import io.micrometer.tracing.Span;
import io.micrometer.tracing.Tracer;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.rabbitmq.RabbitMQContainer;
import pl.restaurant.logging.Sensitive;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(classes = RabbitLoggingTest.RabbitApplication.class, webEnvironment = SpringBootTest.WebEnvironment.NONE,
        properties = "spring.rabbitmq.listener.simple.default-requeue-rejected=false")
@ExtendWith(OutputCaptureExtension.class)
class RabbitLoggingTest {
    private static final String QUEUE = "logging-test";
    private static final String GUEST_QUEUE = "logging-guests";

    @Autowired
    private RabbitTemplate rabbitTemplate;

    @Autowired
    private Tracer tracer;

    @Test
    void aFailingListenerIsLoggedOnceWithTheListenersExceptionItsThrowSiteAndAMaskedPayload(CapturedOutput output)
            throws InterruptedException {
        MessageProperties properties = new MessageProperties();
        properties.setContentType(MessageProperties.CONTENT_TYPE_JSON);
        rabbitTemplate.send(QUEUE, new Message("{\"orderId\":12,\"pesel\":\"06222157267\"}".getBytes(StandardCharsets.UTF_8), properties));

        waitFor(output, "Message from " + QUEUE + " failed");
        Thread.sleep(500);

        assertThat(output).contains("Message from " + QUEUE + " failed (java.lang.IllegalStateException at "
                        + "pl.restaurant.logging.boundary.RabbitLoggingTest$Listener.handle(RabbitLoggingTest.java:")
                .contains("payload {\"orderId\":12,\"pesel\":\"***\"}")
                .doesNotContain("Jan Kowalski", "06222157267", "ListenerExecutionFailedException", "Execution of Rabbit message listener failed");
    }

    @Test
    void aConvertedMessageIsMaskedAsTheListenersTypeSoSensitiveFieldsAreHidden(CapturedOutput output) throws InterruptedException {
        rabbitTemplate.convertAndSend(GUEST_QUEUE, new Guest("Jan", "jan@example.com"));

        waitFor(output, "Message from " + GUEST_QUEUE + " handled");

        assertThat(output).contains("Message from " + GUEST_QUEUE + " handled in ")
                .contains("payload {\"name\":\"Jan\",\"email\":\"***\"}")
                .doesNotContain("jan@example.com");
    }

    @Test
    void theListenersLogLineContinuesTheTraceOfTheSender() throws InterruptedException {
        Logger logger = (Logger) LoggerFactory.getLogger("pl.restaurant.logging.rabbit");
        ListAppender<ILoggingEvent> events = new ListAppender<>();
        events.start();
        logger.addAppender(events);
        Span span = tracer.nextSpan().name("send").start();
        Tracer.SpanInScope scope = tracer.withSpan(span);
        try {
            rabbitTemplate.convertAndSend(GUEST_QUEUE, new Guest("Anna", "anna@example.com"));
        } finally {
            scope.close();
            span.end();
        }

        ILoggingEvent handled = null;
        for (int i = 0; i < 200 && handled == null; i++) {
            handled = events.list.stream().filter(event -> event.getFormattedMessage().contains("payload {\"name\":\"Anna\""))
                    .findFirst().orElse(null);
            Thread.sleep(50);
        }
        logger.detachAppender(events);

        assertThat(handled).isNotNull();
        assertThat(handled.getMDCPropertyMap()).containsEntry("traceId", span.context().traceId());
    }

    private static void waitFor(CapturedOutput output, String text) throws InterruptedException {
        Instant deadline = Instant.now().plus(Duration.ofSeconds(20));
        while (!output.getAll().contains(text) && Instant.now().isBefore(deadline)) {
            Thread.sleep(100);
        }
    }

    @SpringBootConfiguration
    @EnableAutoConfiguration
    static class RabbitApplication {
        @Bean
        @ServiceConnection
        RabbitMQContainer rabbit() {
            return new RabbitMQContainer("rabbitmq:4-management");
        }

        @Bean
        Queue loggingTestQueue() {
            return new Queue(QUEUE);
        }

        @Bean
        Queue guestQueue() {
            return new Queue(GUEST_QUEUE);
        }

        @Bean
        MessageConverter messageConverter() {
            return new JacksonJsonMessageConverter();
        }

        @Bean
        Listener listener() {
            return new Listener();
        }
    }

    static class Listener {
        @RabbitListener(queues = QUEUE)
        void handle(Message message) {
            throw new IllegalStateException("Jan Kowalski, jan@example.com");
        }

        @RabbitListener(queues = GUEST_QUEUE)
        void welcome(Guest guest) {
        }
    }

    record Guest(String name, @Sensitive String email) {
    }
}
