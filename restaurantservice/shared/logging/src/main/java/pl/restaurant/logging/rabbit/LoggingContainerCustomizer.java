package pl.restaurant.logging.rabbit;

import org.springframework.amqp.core.MessageListener;
import org.springframework.amqp.listener.ConditionalRejectingErrorHandler;
import org.springframework.amqp.rabbit.config.ContainerCustomizer;
import org.springframework.amqp.rabbit.listener.SimpleMessageListenerContainer;
import pl.restaurant.logging.ThrowSite;
import pl.restaurant.logging.masking.PayloadMasker;

public class LoggingContainerCustomizer implements ContainerCustomizer<SimpleMessageListenerContainer> {
    private final PayloadMasker masker;
    private final ThrowSite throwSite;

    public LoggingContainerCustomizer(PayloadMasker masker, ThrowSite throwSite) {
        this.masker = masker;
        this.throwSite = throwSite;
    }

    @Override
    public void configure(SimpleMessageListenerContainer container) {
        Object listener = container.getMessageListener();
        if (listener instanceof MessageListener messageListener && !(listener instanceof LoggingMessageListener)) {
            container.setMessageListener(new LoggingMessageListener(messageListener, masker, throwSite));
        }
        if (container.getErrorHandler() != null && container.getErrorHandler().getClass() == ConditionalRejectingErrorHandler.class) {
            container.setErrorHandler(new SilentRejectingErrorHandler());
        }
    }
}
