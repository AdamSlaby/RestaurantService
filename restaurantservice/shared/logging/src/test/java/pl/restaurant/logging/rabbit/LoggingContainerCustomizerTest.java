package pl.restaurant.logging.rabbit;

import com.rabbitmq.client.Channel;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageListener;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.listener.ConditionalRejectingErrorHandler;
import org.springframework.amqp.rabbit.config.SimpleRabbitListenerContainerFactory;
import org.springframework.amqp.rabbit.config.SimpleRabbitListenerEndpoint;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.listener.SimpleMessageListenerContainer;
import org.springframework.amqp.rabbit.listener.api.ChannelAwareMessageListener;
import org.springframework.amqp.rabbit.listener.adapter.MessageListenerAdapter;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.util.ErrorHandler;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.ThrowSite;
import pl.restaurant.logging.masking.PayloadMasker;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

@ExtendWith(OutputCaptureExtension.class)
class LoggingContainerCustomizerTest {
    private final List<Message> received = new ArrayList<>();

    @Test
    void theListenerOfAContainerFromTheFactoryIsWrappedAndTheMessageLoggedMasked(CapturedOutput output) throws Exception {
        SimpleMessageListenerContainer container = container(received::add);

        assertThat(container.getMessageListener()).isInstanceOf(LoggingMessageListener.class);
        container.getMessageListener().onMessage(message());

        assertThat(received).hasSize(1);
        assertThat(output).contains("Message from reservation handled in ")
                .contains("payload {\"name\":\"Jan\",\"pesel\":\"***\"}").doesNotContain("06222157267");
    }

    @Test
    void aFailingListenerIsLoggedAndItsExceptionPassedOnUnchanged(CapturedOutput output) {
        AmqpRejectAndDontRequeueException failure = new AmqpRejectAndDontRequeueException("mail server down");
        SimpleMessageListenerContainer container = container(message -> {
            throw failure;
        });

        assertThatThrownBy(() -> container.getMessageListener().onMessage(message())).isSameAs(failure);
        assertThat(output).contains("Message from reservation failed (org.springframework.amqp.AmqpRejectAndDontRequeueException at ")
                .contains(") in ").doesNotContain("mail server down");
    }

    @Test
    void theListenerMethodsExceptionIsLoggedNotSpringsWrapper(CapturedOutput output) {
        FailingHandler handler = new FailingHandler();
        SimpleMessageListenerContainer container = container(new MessageListenerAdapter(handler));

        ChannelAwareMessageListener listener = (ChannelAwareMessageListener) container.getMessageListener();

        assertThatThrownBy(() -> listener.onMessage(textMessage(), mock(Channel.class)));
        assertThat(handler.received).isEqualTo("reservation 7");
        assertThat(output).contains("Message from reservation failed (java.lang.IllegalStateException at "
                        + "pl.restaurant.logging.rabbit.LoggingContainerCustomizerTest$FailingHandler.handleMessage(")
                .doesNotContain("ListenerExecutionFailedException", "Jan Kowalski");
    }

    @Test
    void springsDefaultErrorHandlerIsReplacedByOneThatDoesNotLog() {
        SimpleMessageListenerContainer container = container(received::add);

        assertThat(container.getErrorHandler()).isInstanceOf(SilentRejectingErrorHandler.class)
                .isInstanceOf(ConditionalRejectingErrorHandler.class);
    }

    @Test
    void aServicesOwnErrorHandlerStays() {
        ErrorHandler own = failure -> {
        };
        SimpleMessageListenerContainer container = container(received::add, own);

        assertThat(container.getErrorHandler()).isSameAs(own);
    }

    @Test
    void aListenerIsWrappedOnlyOnce() {
        SimpleMessageListenerContainer container = container(received::add);
        Object wrapped = container.getMessageListener();

        new LoggingContainerCustomizer(masker(), throwSite()).configure(container);

        assertThat(container.getMessageListener()).isSameAs(wrapped);
    }

    private SimpleMessageListenerContainer container(MessageListener listener) {
        return container(listener, null);
    }

    private SimpleMessageListenerContainer container(MessageListener listener, ErrorHandler errorHandler) {
        SimpleRabbitListenerContainerFactory factory = new SimpleRabbitListenerContainerFactory();
        factory.setConnectionFactory(mock(ConnectionFactory.class));
        if (errorHandler != null) {
            factory.setErrorHandler(errorHandler);
        }
        factory.setContainerCustomizer(new LoggingContainerCustomizer(masker(), throwSite()));
        SimpleRabbitListenerEndpoint endpoint = new SimpleRabbitListenerEndpoint();
        endpoint.setId("reservation-listener");
        endpoint.setQueueNames("reservation");
        endpoint.setMessageListener(listener);
        return factory.createListenerContainer(endpoint);
    }

    private static Message message() {
        MessageProperties properties = new MessageProperties();
        properties.setConsumerQueue("reservation");
        properties.setContentType(MessageProperties.CONTENT_TYPE_JSON);
        return new Message("{\"name\":\"Jan\",\"pesel\":\"06222157267\"}".getBytes(StandardCharsets.UTF_8), properties);
    }

    private static Message textMessage() {
        MessageProperties properties = new MessageProperties();
        properties.setConsumerQueue("reservation");
        properties.setContentType(MessageProperties.CONTENT_TYPE_TEXT_PLAIN);
        return new Message("reservation 7".getBytes(StandardCharsets.UTF_8), properties);
    }

    private static ThrowSite throwSite() {
        return new ThrowSite(List.of("pl.restaurant"), List.of());
    }

    public static class FailingHandler {
        private String received;

        public void handleMessage(String body) {
            received = body;
            throw new IllegalStateException("Jan Kowalski, jan@example.com");
        }
    }

    private static PayloadMasker masker() {
        return new PayloadMasker(new PayloadLoggingPolicy() {
            @Override
            public Set<String> fieldsToMask() {
                return Set.of("pesel");
            }

            @Override
            public int payloadMaxLength() {
                return 500;
            }

            @Override
            public boolean responsePayloads() {
                return false;
            }
        });
    }
}
