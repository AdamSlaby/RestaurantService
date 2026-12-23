package pl.restaurant.newsservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.newsservice.api.request.NewsRequest;
import pl.restaurant.newsservice.business.exception.EmployeeNotFoundException;
import pl.restaurant.newsservice.business.exception.IncorrectImageException;
import pl.restaurant.newsservice.business.exception.IncorrectImageExtensionException;
import pl.restaurant.newsservice.business.exception.InvalidImageSizeException;
import pl.restaurant.newsservice.business.exception.NewsNotFoundException;
import pl.restaurant.newsservice.business.service.EmployeeServiceClient;
import pl.restaurant.newsservice.business.service.NewsService;
import pl.restaurant.newsservice.data.entity.NewsEntity;
import pl.restaurant.newsservice.data.repository.NewsRepo;
import pl.restaurant.time.BusinessTime;
import pl.restaurant.testdatabase.PostgresTest;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
public class NewsServiceTest extends PostgresTest {
    private static final String ONE_PIXEL_WEBP = "UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==";

    @Autowired
    private NewsService newsService;

    @Autowired
    private FileStoragePolicy fileStoragePolicy;

    @Autowired
    private BusinessTime businessTime;

    @Autowired
    private NewsRepo newsRepo;

    @MockitoBean
    private EmployeeServiceClient client;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @AfterEach
    public void clear() throws IOException {
        newsRepo.deleteAll();
        for (Path file : storedFiles()) {
            Files.delete(file);
        }
    }

    @Test
    public void createNewsSuccess() {
        //given
        NewsRequest newsRequest = new NewsRequest(1L, jpeg("test.jpg"), "Test", "Test");
        //when
        when(client.isAdminEmployeeExist(any(Long.class))).thenReturn(true);
        newsService.createNews(newsRequest);
        NewsEntity newsEntity = newsRepo.findAll().get(0);
        //then
        assertThat(newsEntity.getEmployeeId()).isEqualTo(1L);
        assertThat(newsEntity.getImageKey()).matches("[0-9a-f-]{36}\\.jpg");
        assertThat(storedFiles()).containsExactly(stored(newsEntity));
        assertThat(newsEntity.getPublishedDate()).isEqualTo(businessTime.today());
    }

    @Test
    public void createNewsFailureEmployeeIsNotAdmin() {
        //given
        NewsRequest newsRequest = new NewsRequest(1L, jpeg("test.jpg"), "Test", "Test");
        //when
        when(client.isAdminEmployeeExist(any(Long.class))).thenReturn(false);
        //then
        assertThrows(EmployeeNotFoundException.class, () -> newsService.createNews(newsRequest));
        assertThat(storedFiles()).isEmpty();
    }

    @Test
    public void createNewsFailureFileTooLarge() {
        //given
        MockMultipartFile file = new MockMultipartFile("test.jpg", "test.jpg", null, new byte[5000001]);
        NewsRequest newsRequest = new NewsRequest(1L, file, "Test", "Test");
        //when
        when(client.isAdminEmployeeExist(any(Long.class))).thenReturn(true);
        //then
        assertThrows(InvalidImageSizeException.class, () -> newsService.createNews(newsRequest));
        assertThat(storedFiles()).isEmpty();
    }

    @Test
    public void createNewsAcceptsAnImageOfExactlyTheMaximumSize() {
        //given
        byte[] image = Arrays.copyOf(jpegBytes(), 5000000);
        MockMultipartFile file = new MockMultipartFile("test.jpg", "test.jpg", null, image);
        when(client.isAdminEmployeeExist(any(Long.class))).thenReturn(true);
        //when
        newsService.createNews(new NewsRequest(1L, file, "Test", "Test"));
        //then
        assertThat(newsRepo.findAll()).hasSize(1);
    }

    @Test
    public void createNewsWithoutAnImageIsRejected() {
        //given
        NewsRequest newsRequest = new NewsRequest(1L, null, "Test", "Test");
        when(client.isAdminEmployeeExist(any(Long.class))).thenReturn(true);
        //then
        assertThrows(IncorrectImageException.class, () -> newsService.createNews(newsRequest));
    }

    @Test
    public void createNewsWithAFileThatIsNotAnImageIsRejectedWhateverItsName() {
        //given
        byte[] script = "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile file = new MockMultipartFile("photo.jpg", "photo.jpg", "image/jpeg", script);
        NewsRequest newsRequest = new NewsRequest(1L, file, "Test", "Test");
        when(client.isAdminEmployeeExist(any(Long.class))).thenReturn(true);
        //then
        assertThrows(IncorrectImageExtensionException.class, () -> newsService.createNews(newsRequest));
        assertThat(storedFiles()).isEmpty();
    }

    @Test
    public void createNewsAcceptsPngAndWebpAndKeepsTheirType() {
        //given
        MockMultipartFile png = new MockMultipartFile("photo", "photo", null, imageBytes("png"));
        MockMultipartFile webp = new MockMultipartFile("photo", "photo", null,
                Base64.getDecoder().decode(ONE_PIXEL_WEBP));
        when(client.isAdminEmployeeExist(any(Long.class))).thenReturn(true);
        //when
        newsService.createNews(new NewsRequest(1L, png, "Png", "Png"));
        newsService.createNews(new NewsRequest(1L, webp, "Webp", "Webp"));
        //then
        assertThat(newsRepo.findAll()).extracting(NewsEntity::getImageKey)
                .anySatisfy(key -> assertThat(key).endsWith(".png"))
                .anySatisfy(key -> assertThat(key).endsWith(".webp"));
    }

    @Test
    public void newsInfoCarriesThePublicImageUrl() {
        //given
        NewsEntity newsEntity = createNewsWithImage();
        //when
        String imageUrl = newsService.getNewsInfo(newsEntity.getNewsId()).getImageUrl();
        //then
        assertThat(imageUrl).isEqualTo("http://localhost:9000/news/image/" + newsEntity.getImageKey());
    }

    @Test
    public void removeNewsSuccess() {
        //given
        NewsEntity newsEntity = createNewsWithImage();
        //when
        newsService.removeNews(newsEntity.getNewsId());
        List<NewsEntity> all = newsRepo.findAll();
        //then
        assertThat(all).hasSize(0);
        assertThat(storedFiles()).isEmpty();
    }

    @Test
    public void removeNewsFailure() {
        //given
        //when
        //then
        assertThrows(NewsNotFoundException.class, () -> newsService.removeNews(-1L));
    }

    @Test
    public void createNewsRemovesTheNewImageWhenTheTransactionRollsBack() {
        //given
        NewsRequest newsRequest = new NewsRequest(1L, jpeg("test.jpg"), "Test", "Test");
        when(client.isAdminEmployeeExist(any(Long.class))).thenReturn(true);
        //when
        inRolledBackTransaction(() -> newsService.createNews(newsRequest));
        //then
        assertThat(newsRepo.findAll()).isEmpty();
        assertThat(storedFiles()).isEmpty();
    }

    @Test
    public void removeNewsKeepsTheImageWhenTheTransactionRollsBack() {
        //given
        NewsEntity newsEntity = createNewsWithImage();
        //when
        inRolledBackTransaction(() -> newsService.removeNews(newsEntity.getNewsId()));
        //then
        assertThat(newsRepo.findById(newsEntity.getNewsId())).isPresent();
        assertThat(storedFiles()).containsExactly(stored(newsEntity));
    }

    @Test
    public void updateNewsKeepsTheOldImageAndRemovesTheNewOneWhenTheTransactionRollsBack() {
        //given
        NewsEntity newsEntity = createNewsWithImage();
        NewsRequest update = new NewsRequest(1L, jpeg("new.jpg"), "Updated", "Updated");
        //when
        inRolledBackTransaction(() -> newsService.updateNews(newsEntity.getNewsId(), update));
        //then
        assertThat(newsRepo.findById(newsEntity.getNewsId()).orElseThrow().getImageKey())
                .isEqualTo(newsEntity.getImageKey());
        assertThat(storedFiles()).containsExactly(stored(newsEntity));
    }

    @Test
    public void updateNewsReplacesTheImageAfterTheCommit() {
        //given
        NewsEntity newsEntity = createNewsWithImage();
        NewsRequest update = new NewsRequest(1L, jpeg("new.jpg"), "Updated", "Updated");
        //when
        newsService.updateNews(newsEntity.getNewsId(), update);
        //then
        NewsEntity updated = newsRepo.findById(newsEntity.getNewsId()).orElseThrow();
        assertThat(updated.getImageKey()).isNotEqualTo(newsEntity.getImageKey());
        assertThat(storedFiles()).containsExactly(stored(updated));
    }

    private NewsEntity createNewsWithImage() {
        when(client.isAdminEmployeeExist(any(Long.class))).thenReturn(true);
        newsService.createNews(new NewsRequest(1L, jpeg("test.jpg"), "Test", "Test"));
        return newsRepo.findAll().get(0);
    }

    private void inRolledBackTransaction(Runnable action) {
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            action.run();
            status.setRollbackOnly();
        });
    }

    private Path stored(NewsEntity newsEntity) {
        return fileStoragePolicy.basePath().resolve(newsEntity.getImageKey());
    }

    private List<Path> storedFiles() {
        Path folder = fileStoragePolicy.basePath();
        if (!Files.isDirectory(folder)) {
            return List.of();
        }
        try (Stream<Path> files = Files.list(folder)) {
            return files.toList();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static MockMultipartFile jpeg(String name) {
        return new MockMultipartFile(name, name, null, jpegBytes());
    }

    private static byte[] jpegBytes() {
        return imageBytes("jpg");
    }

    private static byte[] imageBytes(String format) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            ImageIO.write(new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB), format, out);
            return out.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
