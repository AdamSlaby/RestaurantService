package pl.restaurant.filestorage;

import org.springframework.util.unit.DataSize;

import java.nio.file.Path;
import java.time.Duration;
import java.util.Set;

public record TestPolicy(Path basePath, DataSize maxSize, Set<String> allowedTypes) implements FileStoragePolicy {
    @Override
    public String publicUrl(String key) {
        return "https://images.example.test/" + key;
    }

    @Override
    public Duration cacheMaxAge() {
        return Duration.ofDays(365);
    }
}
