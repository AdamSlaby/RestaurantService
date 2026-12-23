package pl.restaurant.logging.masking;

import pl.restaurant.logging.PayloadLoggingPolicy;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.cfg.DateTimeFeature;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class PayloadMasker {
    public static final String MASK = "***";

    private final JsonMapper mapper;
    private final Set<String> fields;
    private final int maxLength;

    public PayloadMasker(PayloadLoggingPolicy policy) {
        this.fields = Set.copyOf(policy.fieldsToMask());
        this.maxLength = policy.payloadMaxLength();
        this.mapper = JsonMapper.builderWithJackson2Defaults()
                .disable(DateTimeFeature.WRITE_DATES_AS_TIMESTAMPS)
                .addModule(new MaskingModule(fields))
                .build();
    }

    public String mask(Object value) {
        if (value == null) {
            return "null";
        }
        try {
            JsonNode tree = mapper.valueToTree(value);
            maskTree(tree);
            return truncate(mapper.writeValueAsString(tree));
        } catch (JacksonException ex) {
            return "[" + value.getClass().getSimpleName() + " not serializable]";
        }
    }

    public String maskBody(byte[] body, String contentType) {
        if (body == null || body.length == 0) {
            return "";
        }
        String type = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT);
        String text = new String(body, StandardCharsets.UTF_8);
        if (type.contains("json")) {
            return maskJson(text);
        }
        if (type.startsWith("application/x-www-form-urlencoded")) {
            return maskForm(text);
        }
        return "[" + body.length + " bytes" + (type.isEmpty() ? "" : " " + type) + "]";
    }

    public String maskJson(String json) {
        try {
            JsonNode tree = mapper.readTree(json);
            maskTree(tree);
            return truncate(mapper.writeValueAsString(tree));
        } catch (JacksonException ex) {
            return "[" + json.length() + " characters, not JSON]";
        }
    }

    public String maskForm(String form) {
        List<String> pairs = new ArrayList<>();
        for (String pair : form.split("&")) {
            int separator = pair.indexOf('=');
            String key = separator < 0 ? pair : pair.substring(0, separator);
            String decodedKey = URLDecoder.decode(key, StandardCharsets.UTF_8);
            if (separator >= 0 && fields.contains(decodedKey)) {
                pairs.add(key + "=" + MASK);
            } else {
                pairs.add(pair);
            }
        }
        return truncate(String.join("&", pairs));
    }

    private void maskTree(JsonNode node) {
        if (node instanceof ObjectNode object) {
            for (String name : List.copyOf(object.propertyNames())) {
                JsonNode child = object.get(name);
                if (fields.contains(name) && !child.isNull()) {
                    object.put(name, MASK);
                } else {
                    maskTree(child);
                }
            }
        } else if (node.isArray()) {
            for (JsonNode element : node) {
                maskTree(element);
            }
        }
    }

    private String truncate(String text) {
        if (text.length() <= maxLength) {
            return text;
        }
        return text.substring(0, maxLength) + "...[" + text.length() + " characters]";
    }
}
