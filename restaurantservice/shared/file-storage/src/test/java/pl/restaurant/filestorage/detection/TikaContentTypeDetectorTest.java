package pl.restaurant.filestorage.detection;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;

class TikaContentTypeDetectorTest {
    private static final String ONE_PIXEL_WEBP = "UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==";

    private final ContentTypeDetector detector = new TikaContentTypeDetector();

    @Test
    void detectsJpeg() throws IOException {
        assertThat(detector.detect(image("jpg"))).isEqualTo(new DetectedType("image/jpeg", ".jpg"));
    }

    @Test
    void detectsPng() throws IOException {
        assertThat(detector.detect(image("png"))).isEqualTo(new DetectedType("image/png", ".png"));
    }

    @Test
    void detectsWebp() {
        assertThat(detector.detect(Base64.getDecoder().decode(ONE_PIXEL_WEBP)))
                .isEqualTo(new DetectedType("image/webp", ".webp"));
    }

    @Test
    void detectsTextThatPretendsToBeAnImage() {
        byte[] content = "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8);

        assertThat(detector.detect(content).mediaType()).isNotIn("image/jpeg", "image/png", "image/webp");
    }

    private static byte[] image(String format) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB), format, out);
        return out.toByteArray();
    }
}
