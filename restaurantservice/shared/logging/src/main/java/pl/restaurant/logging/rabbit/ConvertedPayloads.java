package pl.restaurant.logging.rabbit;

import org.springframework.amqp.core.Message;

final class ConvertedPayloads {
    private static final ThreadLocal<Entry> CURRENT = new ThreadLocal<>();

    private ConvertedPayloads() {
    }

    static void remember(Message message, String maskedPayload) {
        CURRENT.set(new Entry(message, maskedPayload));
    }

    static String take(Message message) {
        Entry entry = CURRENT.get();
        CURRENT.remove();
        return entry != null && entry.message() == message ? entry.maskedPayload() : null;
    }

    private record Entry(Message message, String maskedPayload) {
    }
}
