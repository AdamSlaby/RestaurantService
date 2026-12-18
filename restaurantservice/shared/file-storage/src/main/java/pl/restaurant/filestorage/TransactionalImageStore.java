package pl.restaurant.filestorage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import pl.restaurant.filestorage.detection.ContentTypeDetector;
import pl.restaurant.filestorage.detection.DetectedType;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.UUID;

public class TransactionalImageStore implements ImageStore {
    private static final Logger log = LoggerFactory.getLogger(TransactionalImageStore.class);

    private final FileStorage storage;
    private final ContentTypeDetector detector;
    private final FileStoragePolicy policy;

    public TransactionalImageStore(FileStorage storage, ContentTypeDetector detector, FileStoragePolicy policy) {
        this.storage = storage;
        this.detector = detector;
        this.policy = policy;
    }

    @Override
    public String storeForTransaction(InputStream content) {
        requireTransaction();
        byte[] bytes = readWithinLimit(content);
        DetectedType type = detector.detect(bytes);
        if (!policy.allowedTypes().contains(type.mediaType())) {
            throw new RejectedFileException(RejectionReason.TYPE_NOT_ALLOWED);
        }
        String key = UUID.randomUUID() + type.extension();
        storage.store(key, new ByteArrayInputStream(bytes));
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) {
                    deleteLeavingNoTrace(key);
                }
            }
        });
        return key;
    }

    @Override
    public void deleteAfterCommit(String key) {
        requireTransaction();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteLeavingNoTrace(key);
            }
        });
    }

    private void requireTransaction() {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            throw new IllegalStateException("Files can only be stored or deleted inside a transaction");
        }
    }

    private byte[] readWithinLimit(InputStream content) {
        long maxBytes = policy.maxSize().toBytes();
        try {
            byte[] bytes = content.readNBytes((int) Math.min(maxBytes + 1, Integer.MAX_VALUE - 8));
            if (bytes.length == 0) {
                throw new RejectedFileException(RejectionReason.EMPTY);
            }
            if (bytes.length > maxBytes) {
                throw new RejectedFileException(RejectionReason.TOO_LARGE);
            }
            return bytes;
        } catch (IOException ex) {
            throw new FileStorageException("Cannot read the uploaded file", ex);
        }
    }

    private void deleteLeavingNoTrace(String key) {
        try {
            storage.delete(key);
        } catch (RuntimeException ex) {
            log.error("Deleting file {} failed, the file is left behind", key, ex);
        }
    }
}
