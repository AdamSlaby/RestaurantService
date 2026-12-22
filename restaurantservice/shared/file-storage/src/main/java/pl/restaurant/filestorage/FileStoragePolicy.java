package pl.restaurant.filestorage;

import org.springframework.util.unit.DataSize;

import java.nio.file.Path;
import java.time.Duration;
import java.util.Set;

public interface FileStoragePolicy {
    Path basePath();

    DataSize maxSize();

    Set<String> allowedTypes();

    String publicUrl(String key);

    Duration cacheMaxAge();
}
