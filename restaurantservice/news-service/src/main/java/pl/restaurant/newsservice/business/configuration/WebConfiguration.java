package pl.restaurant.newsservice.business.configuration;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import pl.restaurant.filestorage.FileStoragePolicy;

@Configuration
public class WebConfiguration implements WebMvcConfigurer {
    private final FileStoragePolicy fileStoragePolicy;

    public WebConfiguration(FileStoragePolicy fileStoragePolicy) {
        this.fileStoragePolicy = fileStoragePolicy;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/image/**")
                .addResourceLocations("file:" + fileStoragePolicy.basePath().toAbsolutePath().normalize() + "/")
                .setCacheControl(CacheControl.maxAge(fileStoragePolicy.cacheMaxAge()).cachePublic().immutable());
    }
}
