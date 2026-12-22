package pl.restaurant.filestorage.autoconfigure;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.unit.DataSize;
import pl.restaurant.filestorage.FileStorage;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.filestorage.ImageStore;
import pl.restaurant.filestorage.detection.ContentTypeDetector;
import pl.restaurant.filestorage.local.LocalFileStorage;

import java.io.InputStream;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;

class FileStorageAutoConfigurationTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class,
                    FileStorageAutoConfiguration.class));

    private static final String[] COMPLETE = {
            "app.file-storage.base-path=../../images/menu/",
            "app.file-storage.max-size=5MB",
            "app.file-storage.allowed-types=image/jpeg,image/png,image/webp",
            "app.file-storage.public-url-template=https://shop.example.test/menu/image/{key}",
            "app.file-storage.cache-max-age=365d"
    };

    @Test
    void createsTheBeansFromCompleteSettings() {
        runner.withPropertyValues(COMPLETE).run(context -> {
            assertThat(context).hasSingleBean(ImageStore.class);
            assertThat(context).hasSingleBean(ContentTypeDetector.class);
            assertThat(context.getBean(FileStorage.class)).isInstanceOf(LocalFileStorage.class);
            FileStoragePolicy policy = context.getBean(FileStoragePolicy.class);
            assertThat(policy.basePath()).isEqualTo(Path.of("../../images/menu/"));
            assertThat(policy.maxSize()).isEqualTo(DataSize.ofMegabytes(5));
            assertThat(policy.allowedTypes()).containsExactlyInAnyOrder("image/jpeg", "image/png", "image/webp");
            assertThat(policy.publicUrl("abc.jpg")).isEqualTo("https://shop.example.test/menu/image/abc.jpg");
            assertThat(policy.cacheMaxAge()).isEqualTo(Duration.ofDays(365));
        });
    }

    @Test
    void missingBasePathStopsTheStart() {
        runner.withPropertyValues(without("app.file-storage.base-path")).run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("basePath");
        });
    }

    @Test
    void withoutACacheAgeTheServiceDoesNotStart() {
        runner.withPropertyValues(without("app.file-storage.cache-max-age")).run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("cacheMaxAge");
        });
    }

    @Test
    void missingAllowedTypesStopTheStart() {
        runner.withPropertyValues(without("app.file-storage.allowed-types")).run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("allowedTypes");
        });
    }

    @Test
    void aUrlTemplateWithoutTheKeyStopsTheStart() {
        runner.withPropertyValues(COMPLETE)
                .withPropertyValues("app.file-storage.public-url-template=https://shop.example.test/menu/image/")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("publicUrlTemplate");
                });
    }

    @Test
    void stepsAsideForAFileStorageOfTheService() {
        runner.withPropertyValues(COMPLETE).withUserConfiguration(OwnStorage.class).run(context -> {
            assertThat(context.getBean(FileStorage.class)).isSameAs(OwnStorage.STORAGE);
            assertThat(context).hasSingleBean(ImageStore.class);
        });
    }

    private static String[] without(String property) {
        return Arrays.stream(COMPLETE).filter(value -> !value.startsWith(property + "=")).toArray(String[]::new);
    }

    @Configuration(proxyBeanMethods = false)
    static class OwnStorage {
        static final FileStorage STORAGE = new FileStorage() {
            @Override
            public void store(String key, InputStream content) {
            }

            @Override
            public InputStream open(String key) {
                return InputStream.nullInputStream();
            }

            @Override
            public void delete(String key) {
            }
        };

        @Bean
        FileStorage fileStorage() {
            return STORAGE;
        }
    }
}
