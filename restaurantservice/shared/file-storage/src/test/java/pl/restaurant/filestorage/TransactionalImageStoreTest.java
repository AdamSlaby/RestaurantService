package pl.restaurant.filestorage;

import org.junit.jupiter.api.Test;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.unit.DataSize;
import pl.restaurant.filestorage.detection.DetectedType;

import java.io.ByteArrayInputStream;
import java.nio.file.Path;
import java.util.Set;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TransactionalImageStoreTest {
    private final InMemoryFileStorage storage = new InMemoryFileStorage();
    private final TransactionTemplate transaction = new TransactionTemplate(new NoOpTransactionManager());
    private DetectedType detected = new DetectedType("image/png", ".png");
    private final ImageStore store = new TransactionalImageStore(storage, content -> detected,
            new TestPolicy(Path.of("unused"), DataSize.ofBytes(10), Set.of("image/jpeg", "image/png")));

    @Test
    void keepsTheStoredFileWhenTheTransactionCommits() {
        String key = transaction.execute(status -> store.storeForTransaction(content(5)));

        assertThat(key).matches("[0-9a-f-]{36}\\.png");
        assertThat(storage.files()).containsOnlyKeys(key);
        assertThat(storage.files().get(key)).hasSize(5);
    }

    @Test
    void deletesTheStoredFileWhenTheTransactionRollsBack() {
        AtomicReference<String> key = new AtomicReference<>();

        transaction.executeWithoutResult(status -> {
            key.set(store.storeForTransaction(content(5)));
            assertThat(storage.files()).containsOnlyKeys(key.get());
            status.setRollbackOnly();
        });

        assertThat(storage.files()).isEmpty();
    }

    @Test
    void deletesAFileOnlyAfterTheTransactionCommits() {
        storage.files().put("old.png", new byte[1]);

        transaction.executeWithoutResult(status -> {
            store.deleteAfterCommit("old.png");
            assertThat(storage.files()).containsKey("old.png");
        });

        assertThat(storage.files()).isEmpty();
    }

    @Test
    void keepsAFileMarkedForDeletionWhenTheTransactionRollsBack() {
        storage.files().put("old.png", new byte[1]);

        transaction.executeWithoutResult(status -> {
            store.deleteAfterCommit("old.png");
            status.setRollbackOnly();
        });

        assertThat(storage.files()).containsOnlyKeys("old.png");
    }

    @Test
    void aFailedDeleteAfterTheCommitDoesNotFailTheCommittedWork() {
        storage.files().put("old.png", new byte[1]);
        storage.failOnDelete();

        transaction.executeWithoutResult(status -> store.deleteAfterCommit("old.png"));

        assertThat(storage.files()).containsOnlyKeys("old.png");
    }

    @Test
    void acceptsAFileOfExactlyTheMaximumSize() {
        String key = transaction.execute(status -> store.storeForTransaction(content(10)));

        assertThat(storage.files().get(key)).hasSize(10);
    }

    @Test
    void rejectsAFileLargerThanTheMaximumSize() {
        assertThatThrownBy(() -> transaction.execute(status -> store.storeForTransaction(content(11))))
                .isInstanceOfSatisfying(RejectedFileException.class,
                        ex -> assertThat(ex.reason()).isEqualTo(RejectionReason.TOO_LARGE));
        assertThat(storage.files()).isEmpty();
    }

    @Test
    void rejectsAnEmptyFile() {
        assertThatThrownBy(() -> transaction.execute(status -> store.storeForTransaction(content(0))))
                .isInstanceOfSatisfying(RejectedFileException.class,
                        ex -> assertThat(ex.reason()).isEqualTo(RejectionReason.EMPTY));
    }

    @Test
    void rejectsAContentTypeThatIsNotAllowed() {
        detected = new DetectedType("text/plain", ".txt");

        assertThatThrownBy(() -> transaction.execute(status -> store.storeForTransaction(content(5))))
                .isInstanceOfSatisfying(RejectedFileException.class,
                        ex -> assertThat(ex.reason()).isEqualTo(RejectionReason.TYPE_NOT_ALLOWED));
        assertThat(storage.files()).isEmpty();
    }

    @Test
    void refusesToStoreWithoutATransaction() {
        assertThatThrownBy(() -> store.storeForTransaction(content(5)))
                .isInstanceOf(IllegalStateException.class);
        assertThat(storage.files()).isEmpty();
    }

    @Test
    void refusesToDeleteWithoutATransaction() {
        storage.files().put("old.png", new byte[1]);

        assertThatThrownBy(() -> store.deleteAfterCommit("old.png"))
                .isInstanceOf(IllegalStateException.class);
        assertThat(storage.files()).containsOnlyKeys("old.png");
    }

    private static ByteArrayInputStream content(int size) {
        return new ByteArrayInputStream(new byte[size]);
    }
}
