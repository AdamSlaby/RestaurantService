package pl.restaurant.logging;

import org.slf4j.Logger;
import org.slf4j.spi.LoggingEventBuilder;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.StringJoiner;

public final class BoundaryLog {
    private final String summary;
    private final Map<String, Object> fields = new LinkedHashMap<>();
    private final StringJoiner payloads = new StringJoiner(", ");

    private BoundaryLog(String summary) {
        this.summary = summary;
    }

    public static BoundaryLog of(String summary) {
        return new BoundaryLog(summary);
    }

    public BoundaryLog field(String name, Object value) {
        if (value != null) {
            fields.put(name, value);
        }
        return this;
    }

    public BoundaryLog payload(String label, String payload) {
        if (payload != null && !payload.isEmpty()) {
            payloads.add(label + " " + payload);
        }
        return this;
    }

    public void info(Logger log) {
        write(log.atInfo());
    }

    public void warn(Logger log) {
        write(log.atWarn());
    }

    private void write(LoggingEventBuilder event) {
        String message = payloads.length() == 0 ? summary : summary + ", " + payloads;
        event = event.setMessage(message);
        for (Map.Entry<String, Object> field : fields.entrySet()) {
            event = event.addKeyValue(field.getKey(), field.getValue());
        }
        event.log();
    }
}
