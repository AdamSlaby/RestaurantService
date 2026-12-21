package pl.restaurant.logging.rabbit;

import org.springframework.amqp.listener.ConditionalRejectingErrorHandler;

final class SilentRejectingErrorHandler extends ConditionalRejectingErrorHandler {
    @Override
    protected void log(Throwable failure) {
    }
}
