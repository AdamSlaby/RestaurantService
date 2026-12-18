package pl.restaurant.menuservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import pl.restaurant.menuservice.api.request.Meal;
import pl.restaurant.menuservice.business.service.MealService;
import pl.restaurant.menuservice.business.service.MealServiceImpl;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.repository.MealRepo;
import pl.restaurant.menuservice.data.repository.TypeRepo;

import java.io.File;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;

@SpringBootTest
@ActiveProfiles("test")
public class MealServiceImageTest {
    @Autowired
    private MealService mealService;

    @MockitoSpyBean
    private MealRepo mealRepo;

    @Autowired
    private TypeRepo typeRepo;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Value("${app.file.path}")
    private String path;

    private final List<String> prefixes = new ArrayList<>();

    @AfterEach
    public void clear() {
        mealRepo.deleteAll();
        typeRepo.deleteAll();
        prefixes.forEach(prefix -> filesStartingWith(prefix).forEach(File::delete));
    }

    @Test
    public void addMealRemovesTheNewImageWhenTheTransactionRollsBack() {
        //given
        String prefix = uniquePrefix();
        Meal meal = meal("Omlet", prefix);
        //when
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            mealService.addMeal(meal);
            status.setRollbackOnly();
        });
        //then
        assertThat(mealRepo.findByName("Omlet")).isEmpty();
        assertThat(filesStartingWith(prefix)).isEmpty();
    }

    @Test
    public void updateMealKeepsTheOldImageAndRemovesTheNewOneWhenTheUpdateFails() throws IOException {
        //given
        MealEntity existing = savedMealWithImage("Omlet");
        String oldImageName = imageNameOf(existing);
        String newPrefix = uniquePrefix();
        doThrow(new IllegalStateException("database unavailable")).when(mealRepo).save(any(MealEntity.class));
        //when
        assertThatThrownBy(() -> mealService.updateMeal(existing.getMealId(), meal("Omlet", newPrefix)))
                .isInstanceOf(IllegalStateException.class);
        //then
        assertThat(mealRepo.findById(existing.getMealId()).orElseThrow().getImageUrl())
                .isEqualTo(existing.getImageUrl());
        assertThat(new File(path + oldImageName)).exists();
        assertThat(filesStartingWith(newPrefix)).isEmpty();
    }

    @Test
    public void updateMealReplacesTheImageAfterTheCommit() throws IOException {
        //given
        MealEntity existing = savedMealWithImage("Omlet");
        String oldImageName = imageNameOf(existing);
        String newPrefix = uniquePrefix();
        //when
        mealService.updateMeal(existing.getMealId(), meal("Omlet", newPrefix));
        //then
        MealEntity updated = mealRepo.findById(existing.getMealId()).orElseThrow();
        assertThat(new File(path + oldImageName)).doesNotExist();
        assertThat(imageNameOf(updated)).startsWith(newPrefix + "_");
        assertThat(new File(path + imageNameOf(updated))).exists();
    }

    private MealEntity savedMealWithImage(String name) throws IOException {
        String imageName = uniquePrefix() + "_1.jpg";
        Files.createFile(new File(path + imageName).toPath());
        return mealRepo.save(MealEntity.builder()
                .name(name)
                .price(BigDecimal.valueOf(20.5))
                .imageUrl(MealServiceImpl.IMAGE_URL + imageName)
                .isBest(false)
                .type(type())
                .build());
    }

    private Meal meal(String name, String imagePrefix) {
        return Meal.builder()
                .name(name)
                .typeId(type().getTypeId())
                .price(BigDecimal.valueOf(22.5))
                .image(new MockMultipartFile(imagePrefix + ".jpg", imagePrefix + ".jpg", null, new byte[5]))
                .ingredients("[]")
                .build();
    }

    private TypeEntity type() {
        return typeRepo.findByName("Dania główne")
                .orElseGet(() -> typeRepo.save(TypeEntity.builder().name("Dania główne").build()));
    }

    private String imageNameOf(MealEntity meal) {
        return meal.getImageUrl().substring(MealServiceImpl.IMAGE_URL.length());
    }

    private String uniquePrefix() {
        String prefix = "m-" + UUID.randomUUID();
        prefixes.add(prefix);
        return prefix;
    }

    private List<File> filesStartingWith(String prefix) {
        File[] files = new File(path).listFiles((dir, name) -> name.startsWith(prefix + "_"));
        if (files == null) {
            return List.of();
        }
        return List.of(files);
    }
}
