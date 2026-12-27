package pl.restaurant.menuservice.component;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.testdatabase.PostgresTest;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ImageCachingTest extends PostgresTest {
    private static final String KEY = "6f1c2a7e-6b0f-4d1e-9c3a-2f7d8e9a1b2c.jpg";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private FileStoragePolicy policy;

    @AfterEach
    void removeImage() throws IOException {
        Files.deleteIfExists(policy.basePath().resolve(KEY));
    }

    @Test
    void aStoredImageMayBeCachedForAYearBecauseItsNameNeverChanges() throws Exception {
        Path image = policy.basePath().resolve(KEY);
        Files.createDirectories(image.getParent());
        Files.write(image, new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0});

        mvc.perform(get("/image/" + KEY))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "max-age=31536000, public, immutable"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"soups", "main-courses", "fish", "salads", "desserts", "beverages", "default"})
    void theMealTypesFirstImagesComeWithTheService(String name) throws Exception {
        mvc.perform(get("/image/type-" + name + ".jpg"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/jpeg"));
    }

    @Test
    void aMissingImageIsNotCached() throws Exception {
        mvc.perform(get("/image/missing.jpg"))
                .andExpect(status().isNotFound())
                .andExpect(header().string("Cache-Control", not(containsString("immutable"))));
    }
}
