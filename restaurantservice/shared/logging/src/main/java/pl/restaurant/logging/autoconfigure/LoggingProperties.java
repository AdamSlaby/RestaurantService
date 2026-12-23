package pl.restaurant.logging.autoconfigure;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.logging.ClientLoggingPolicy;
import pl.restaurant.logging.PayloadLoggingPolicy;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Validated
@ConfigurationProperties("app.logging")
public record LoggingProperties(@NotEmpty Set<@NotBlank String> maskedFields,
                                Set<@NotBlank String> additionalMaskedFields,
                                @Positive int payloadMaxLength,
                                boolean responsePayloads,
                                List<@NotBlank String> skippedClientPaths) implements PayloadLoggingPolicy, ClientLoggingPolicy {
    public LoggingProperties {
        maskedFields = maskedFields == null ? Set.of() : Set.copyOf(maskedFields);
        additionalMaskedFields = additionalMaskedFields == null ? Set.of() : Set.copyOf(additionalMaskedFields);
        skippedClientPaths = skippedClientPaths == null ? List.of() : List.copyOf(skippedClientPaths);
    }

    @Override
    public Set<String> fieldsToMask() {
        Set<String> all = new HashSet<>(maskedFields);
        all.addAll(additionalMaskedFields);
        return Set.copyOf(all);
    }
}
