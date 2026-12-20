package pl.restaurant.newsservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.newsservice.api.request.NewsRequest;
import pl.restaurant.newsservice.business.service.EmployeeServiceClient;
import pl.restaurant.newsservice.business.service.NewsService;
import pl.restaurant.newsservice.config.MutableClock;
import pl.restaurant.newsservice.data.repository.NewsRepo;
import pl.restaurant.testdatabase.PostgresTest;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
@Import(NewsTimesTest.ClockConfiguration.class)
public class NewsTimesTest extends PostgresTest {

    @TestConfiguration
    static class ClockConfiguration {
        @Bean
        MutableClock clock() {
            return new MutableClock(Instant.parse("2026-12-18T12:00:00Z"));
        }
    }

    @Autowired
    private MutableClock clock;

    @Autowired
    private NewsService newsService;

    @Autowired
    private NewsRepo newsRepo;

    @Autowired
    private FileStoragePolicy fileStoragePolicy;

    @MockitoBean
    private EmployeeServiceClient employeeClient;

    @AfterEach
    void clear() throws IOException {
        newsRepo.deleteAll();
        if (Files.isDirectory(fileStoragePolicy.basePath())) {
            try (Stream<Path> files = Files.list(fileStoragePolicy.basePath())) {
                for (Path file : files.toList()) {
                    Files.delete(file);
                }
            }
        }
    }

    @ParameterizedTest(name = "news created at {0} is published on {1}")
    @CsvSource({
            "2026-12-18T22:59:59Z, 2026-12-18",
            "2026-12-18T23:30:00Z, 2026-12-19",
            "2026-07-14T21:59:59Z, 2026-07-14",
            "2026-07-14T22:30:00Z, 2026-07-15"
    })
    void newsIsPublishedOnTheRestaurantsDay(String now, String day) throws IOException {
        when(employeeClient.isAdminEmployeeExist(any(Long.class))).thenReturn(true);
        clock.set(Instant.parse(now));

        newsService.createNews(new NewsRequest(1L, jpeg(), "Nowe danie", "Od jutra w menu"));

        assertThat(newsRepo.findAll()).extracting(news -> news.getPublishedDate()).containsExactly(LocalDate.parse(day));
    }

    private static MockMultipartFile jpeg() throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB), "jpg", out);
        return new MockMultipartFile("photo.jpg", "photo.jpg", null, out.toByteArray());
    }
}
