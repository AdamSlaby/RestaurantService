package pl.restaurant.filestorage;

import java.io.InputStream;

public interface ImageStore {
    String storeForTransaction(InputStream content);

    void deleteAfterCommit(String key);
}
