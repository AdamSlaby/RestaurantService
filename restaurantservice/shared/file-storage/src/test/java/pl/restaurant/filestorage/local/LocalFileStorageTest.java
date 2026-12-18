package pl.restaurant.filestorage.local;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.util.unit.DataSize;
import pl.restaurant.filestorage.FileStorageException;
import pl.restaurant.filestorage.TestPolicy;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LocalFileStorageTest {
    @TempDir
    Path root;

    private LocalFileStorage storage() {
        return new LocalFileStorage(new TestPolicy(root.resolve("menu"), DataSize.ofMegabytes(1), Set.of()));
    }

    @Test
    void storesAFileThatCanBeOpenedAgain() throws IOException {
        storage().store("a.jpg", bytes("image"));

        try (InputStream content = storage().open("a.jpg")) {
            assertThat(new String(content.readAllBytes(), StandardCharsets.UTF_8)).isEqualTo("image");
        }
        assertThat(root.resolve("menu/a.jpg")).hasContent("image");
    }

    @Test
    void leavesNoTemporaryFileBehind() throws IOException {
        storage().store("a.jpg", bytes("image"));

        try (Stream<Path> files = Files.list(root.resolve("menu"))) {
            assertThat(files).containsExactly(root.resolve("menu/a.jpg"));
        }
    }

    @Test
    void deletesAFile() {
        storage().store("a.jpg", bytes("image"));

        storage().delete("a.jpg");

        assertThat(root.resolve("menu/a.jpg")).doesNotExist();
    }

    @Test
    void deletingAMissingFileIsNotAnError() {
        storage().delete("missing.jpg");

        assertThat(root.resolve("menu/missing.jpg")).doesNotExist();
    }

    @Test
    void openingAMissingFileFails() {
        assertThatThrownBy(() -> storage().open("missing.jpg")).isInstanceOf(FileStorageException.class);
    }

    @Test
    void refusesKeysThatLeaveTheStorageFolder() throws IOException {
        Files.writeString(root.resolve("secret.txt"), "secret");

        assertThatThrownBy(() -> storage().open("../secret.txt")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> storage().delete("../secret.txt")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> storage().store("../evil.jpg", bytes("x")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> storage().open(root.resolve("secret.txt").toString()))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(root.resolve("secret.txt")).exists();
        assertThat(root.resolve("evil.jpg")).doesNotExist();
    }

    @Test
    void refusesABlankKey() {
        assertThatThrownBy(() -> storage().store(" ", bytes("x"))).isInstanceOf(IllegalArgumentException.class);
    }

    private static InputStream bytes(String text) {
        return new ByteArrayInputStream(text.getBytes(StandardCharsets.UTF_8));
    }
}
