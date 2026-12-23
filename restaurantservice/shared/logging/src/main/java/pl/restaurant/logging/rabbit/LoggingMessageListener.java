package pl.restaurant.logging.rabbit;

import com.rabbitmq.client.Channel;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageListener;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.listener.api.ChannelAwareMessageListener;
import org.springframework.amqp.listener.ListenerExecutionFailedException;
import pl.restaurant.logging.BoundaryLog;
import pl.restaurant.logging.ThrowSite;
import pl.restaurant.logging.masking.PayloadMasker;

final class LoggingMessageListener implements ChannelAwareMessageListener {
    private static final Logger log = LoggerFactory.getLogger("pl.restaurant.logging.rabbit");

    private final MessageListener delegate;
    private final PayloadMasker masker;
    private final ThrowSite throwSite;

    LoggingMessageListener(MessageListener delegate, PayloadMasker masker, ThrowSite throwSite) {
        this.delegate = delegate;
        this.masker = masker;
        this.throwSite = throwSite;
    }

    MessageListener delegate() {
        return delegate;
    }

    @Override
    public void onMessage(Message message) {
        try {
            handle(message, () -> delegate.onMessage(message));
        } catch (RuntimeException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    @Override
    public void onMessage(Message message, Channel channel) throws Exception {
        if (delegate instanceof ChannelAwareMessageListener channelAware) {
            handle(message, () -> channelAware.onMessage(message, channel));
        } else {
            onMessage(message);
        }
    }

    private void handle(Message message, Handler handler) throws Exception {
        long start = System.nanoTime();
        try {
            handler.run();
        } catch (Exception ex) {
            Throwable cause = ex instanceof ListenerExecutionFailedException && ex.getCause() != null ? ex.getCause() : ex;
            entry(message, "failed (" + throwSite.describe(cause) + ")", start)
                    .field("exception", cause.getClass().getName())
                    .field("exceptionAt", throwSite.of(cause))
                    .warn(log);
            throw ex;
        }
        entry(message, "handled", start).info(log);
    }

    private BoundaryLog entry(Message message, String outcome, long start) {
        MessageProperties properties = message.getMessageProperties();
        long durationMs = (System.nanoTime() - start) / 1_000_000;
        return BoundaryLog.of("Message from " + properties.getConsumerQueue() + " " + outcome + " in " + durationMs + " ms")
                .field("boundary", "rabbit")
                .field("queue", properties.getConsumerQueue())
                .field("outcome", outcome.startsWith("failed") ? "failed" : outcome)
                .field("durationMs", durationMs)
                .payload("payload", payload(message));
    }

    private String payload(Message message) {
        String converted = ConvertedPayloads.take(message);
        return converted != null ? converted : masker.maskBody(message.getBody(), message.getMessageProperties().getContentType());
    }

    @FunctionalInterface
    private interface Handler {
        void run() throws Exception;
    }
}
