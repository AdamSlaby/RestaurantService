package pl.restaurant.filestorage;

import java.io.InputStream;

public interface FileStorage {
    void store(String key, InputStream content);

    InputStream open(String key);

    void delete(String key);
}
