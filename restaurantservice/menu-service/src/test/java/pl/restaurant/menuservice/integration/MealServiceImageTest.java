package pl.restaurant.menuservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.dictionary.Language;
import pl.restaurant.menuservice.api.request.Meal;
import pl.restaurant.menuservice.business.exception.image.IncorrectImageException;
import pl.restaurant.menuservice.business.exception.image.IncorrectImageExtensionException;
import pl.restaurant.menuservice.business.exception.image.InvalidImageSizeException;
import pl.restaurant.menuservice.business.service.MealService;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.repository.MealRepo;
import pl.restaurant.menuservice.data.repository.TypeRepo;
import pl.restaurant.testdatabase.PostgresTest;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;

@SpringBootTest
@ActiveProfiles("test")
public class MealServiceImageTest extends PostgresTest {
    private static final String ONE_PIXEL_WEBP = "UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==";

    @Autowired
    private MealService mealService;

    @MockitoSpyBean
    private MealRepo mealRepo;

    @Autowired
    private TypeRepo typeRepo;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private FileStoragePolicy fileStoragePolicy;

    @AfterEach
    public void clear() throws IOException {
        mealRepo.deleteAll();
        for (Path file : storedFiles()) {
            Files.delete(file);
        }
    }

    @Test
    public void addMealStoresTheImageUnderItsKey() {
        //when
        mealService.addMeal(meal("Omlet", imageBytes("jpg")));
        //then
        MealEntity saved = mealRepo.findByName("Omlet").orElseThrow();
        assertThat(saved.getImageKey()).matches("[0-9a-f-]{36}\\.jpg");
        assertThat(storedFiles()).containsExactly(stored(saved.getImageKey()));
    }

    @Test
    public void addMealRemovesTheNewImageWhenTheTransactionRollsBack() {
        //given
        Meal meal = meal("Omlet", imageBytes("jpg"));
        //when
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            mealService.addMeal(meal);
            status.setRollbackOnly();
        });
        //then
        assertThat(mealRepo.findByName("Omlet")).isEmpty();
        assertThat(storedFiles()).isEmpty();
    }

    @Test
    public void addMealWithoutAnImageIsRejected() {
        //given
        Meal meal = meal("Omlet", null);
        //then
        assertThatThrownBy(() -> mealService.addMeal(meal)).isInstanceOf(IncorrectImageException.class);
        assertThat(mealRepo.findByName("Omlet")).isEmpty();
    }

    @Test
    public void addMealWithAFileThatIsNotAnImageIsRejectedWhateverItsName() {
        //given
        Meal meal = meal("Omlet", "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8));
        //then
        assertThatThrownBy(() -> mealService.addMeal(meal)).isInstanceOf(IncorrectImageExtensionException.class);
        assertThat(storedFiles()).isEmpty();
    }

    @Test
    public void addMealAcceptsAnImageOfExactlyTheMaximumSizeAndRefusesOneByteMore() {
        //given
        Meal largest = meal("Omlet", Arrays.copyOf(imageBytes("jpg"), 5000000));
        Meal tooLarge = meal("Jajecznica", Arrays.copyOf(imageBytes("jpg"), 5000001));
        //when
        mealService.addMeal(largest);
        //then
        assertThat(mealRepo.findByName("Omlet")).isPresent();
        assertThatThrownBy(() -> mealService.addMeal(tooLarge)).isInstanceOf(InvalidImageSizeException.class);
        assertThat(mealRepo.findByName("Jajecznica")).isEmpty();
    }

    @Test
    public void addMealAcceptsPngAndWebpAndKeepsTheirType() {
        //when
        mealService.addMeal(meal("Omlet", imageBytes("png")));
        mealService.addMeal(meal("Jajecznica", Base64.getDecoder().decode(ONE_PIXEL_WEBP)));
        //then
        assertThat(mealRepo.findByName("Omlet").orElseThrow().getImageKey()).endsWith(".png");
        assertThat(mealRepo.findByName("Jajecznica").orElseThrow().getImageKey()).endsWith(".webp");
    }

    @Test
    public void mealInfoCarriesThePublicImageUrl() {
        //given
        mealService.addMeal(meal("Omlet", imageBytes("jpg")));
        MealEntity saved = mealRepo.findByName("Omlet").orElseThrow();
        //when
        String imageUrl = mealService.getMealInfo(saved.getMealId()).getImageUrl();
        //then
        assertThat(imageUrl).isEqualTo("http://localhost:9000/menu/image/" + saved.getImageKey());
    }

    @Test
    public void updateMealKeepsTheOldImageAndRemovesTheNewOneWhenTheUpdateFails() {
        //given
        mealService.addMeal(meal("Omlet", imageBytes("jpg")));
        MealEntity existing = mealRepo.findByName("Omlet").orElseThrow();
        doThrow(new IllegalStateException("database unavailable")).when(mealRepo).save(any(MealEntity.class));
        //when
        assertThatThrownBy(() -> mealService.updateMeal(existing.getMealId(), meal("Omlet", imageBytes("png"))))
                .isInstanceOf(IllegalStateException.class);
        //then
        assertThat(mealRepo.findById(existing.getMealId()).orElseThrow().getImageKey())
                .isEqualTo(existing.getImageKey());
        assertThat(storedFiles()).containsExactly(stored(existing.getImageKey()));
    }

    @Test
    public void updateMealReplacesTheImageAfterTheCommit() {
        //given
        mealService.addMeal(meal("Omlet", imageBytes("jpg")));
        MealEntity existing = mealRepo.findByName("Omlet").orElseThrow();
        //when
        mealService.updateMeal(existing.getMealId(), meal("Omlet", imageBytes("png")));
        //then
        MealEntity updated = mealRepo.findById(existing.getMealId()).orElseThrow();
        assertThat(updated.getImageKey()).endsWith(".png");
        assertThat(storedFiles()).containsExactly(stored(updated.getImageKey()));
    }

    private Meal meal(String name, byte[] image) {
        return Meal.builder()
                .name(name)
                .typeId(type().getTypeId())
                .price(BigDecimal.valueOf(22.5))
                .image(image == null ? null : new MockMultipartFile("photo.jpg", "photo.jpg", null, image))
                .ingredients("[]")
                .build();
    }

    private TypeEntity type() {
        return typeRepo.findByName(Language.PL, "Dania główne").orElseThrow();
    }

    private Path stored(String key) {
        return fileStoragePolicy.basePath().resolve(key);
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
