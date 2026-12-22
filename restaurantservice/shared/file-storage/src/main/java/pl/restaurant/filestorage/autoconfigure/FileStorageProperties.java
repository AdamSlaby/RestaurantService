package pl.restaurant.filestorage.autoconfigure;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.unit.DataSize;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.filestorage.FileStoragePolicy;

import java.nio.file.Path;
import java.time.Duration;
import java.util.Set;

@Validated
@ConfigurationProperties(prefix = "app.file-storage")
public record FileStorageProperties(@NotNull Path basePath, @NotNull DataSize maxSize,
                                    @NotEmpty Set<@NotBlank String> allowedTypes,
                                    @NotBlank @Pattern(regexp = ".*\\{key}.*") String publicUrlTemplate,
                                    @NotNull Duration cacheMaxAge)
        implements FileStoragePolicy {

    @Override
    public String publicUrl(String key) {
        return publicUrlTemplate.replace("{key}", key);
    }
}
