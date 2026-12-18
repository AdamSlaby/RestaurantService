package pl.restaurant.filestorage.autoconfigure;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import pl.restaurant.filestorage.FileStorage;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.filestorage.ImageStore;
import pl.restaurant.filestorage.TransactionalImageStore;
import pl.restaurant.filestorage.detection.ContentTypeDetector;
import pl.restaurant.filestorage.detection.TikaContentTypeDetector;
import pl.restaurant.filestorage.local.LocalFileStorage;

@AutoConfiguration
@EnableConfigurationProperties(FileStorageProperties.class)
public class FileStorageAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public FileStorage fileStorage(FileStoragePolicy policy) {
        return new LocalFileStorage(policy);
    }

    @Bean
    @ConditionalOnMissingBean
    public ContentTypeDetector contentTypeDetector() {
        return new TikaContentTypeDetector();
    }

    @Bean
    @ConditionalOnMissingBean
    public ImageStore imageStore(FileStorage storage, ContentTypeDetector detector, FileStoragePolicy policy) {
        return new TransactionalImageStore(storage, detector, policy);
    }
}
