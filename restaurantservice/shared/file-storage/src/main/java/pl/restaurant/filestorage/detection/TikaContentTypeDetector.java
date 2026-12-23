package pl.restaurant.filestorage.detection;

import org.apache.tika.Tika;
import org.apache.tika.mime.MimeTypeException;
import org.apache.tika.mime.MimeTypes;

public class TikaContentTypeDetector implements ContentTypeDetector {
    private final Tika tika = new Tika();
    private final MimeTypes mimeTypes = MimeTypes.getDefaultMimeTypes();

    @Override
    public DetectedType detect(byte[] content) {
        String mediaType = tika.detect(content);
        try {
            return new DetectedType(mediaType, mimeTypes.forName(mediaType).getExtension());
        } catch (MimeTypeException ex) {
            return new DetectedType(mediaType, "");
        }
    }
}
