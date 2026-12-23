package pl.restaurant.filestorage.detection;

public interface ContentTypeDetector {
    DetectedType detect(byte[] content);
}
