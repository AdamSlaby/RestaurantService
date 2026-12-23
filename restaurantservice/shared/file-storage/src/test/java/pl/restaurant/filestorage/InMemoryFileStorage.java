package pl.restaurant.filestorage;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.HashMap;
import java.util.Map;

class InMemoryFileStorage implements FileStorage {
    private final Map<String, byte[]> files = new HashMap<>();
    private boolean failOnDelete;

    @Override
    public void store(String key, InputStream content) {
        try {
            files.put(key, content.readAllBytes());
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    @Override
    public InputStream open(String key) {
        return new ByteArrayInputStream(files.get(key));
    }

    @Override
    public void delete(String key) {
        if (failOnDelete) {
            throw new FileStorageException("disk unavailable", new IOException("disk unavailable"));
        }
        files.remove(key);
    }

    Map<String, byte[]> files() {
        return files;
    }

    void failOnDelete() {
        failOnDelete = true;
    }
}
