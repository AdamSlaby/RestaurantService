package pl.restaurant.menuservice.component;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import org.jeasy.random.EasyRandom;
import org.jeasy.random.EasyRandomParameters;
import org.jeasy.random.FieldPredicates;
import jakarta.persistence.GeneratedValue;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.*;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.multipart.MultipartFile;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.menuservice.api.request.Ingredient;
import pl.restaurant.menuservice.api.request.Meal;
import pl.restaurant.menuservice.api.request.Order;
import pl.restaurant.menuservice.data.entity.IngredientEntity;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.MenuEntity;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.entity.UnitEntity;
import pl.restaurant.menuservice.data.repository.*;
import tools.jackson.core.JacksonException;

import java.io.*;
import java.math.BigDecimal;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SuppressWarnings("removal")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@AutoConfigureTestRestTemplate
public class MealControllerTest {
    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private MealRepo mealRepo;

    @Autowired
    private TypeRepo typeRepo;

    @Autowired
    private IngredientRepo ingredientRepo;

    @Autowired
    private UnitRepo unitRepo;

    @Autowired
    private MealIngredientRepo mealIngredientRepo;

    @Autowired
    private MenuRepo menuRepo;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @LocalServerPort
    private int port;

    @Autowired
    private FileStoragePolicy fileStoragePolicy;

    private URL url;

    @BeforeEach
    public void setUp() throws Exception {

        getUnit("kg");
        this.url = URI.create("http://localhost:" + port + "/").toURL();
    }

    @AfterEach
    public void clear() throws IOException {
        if (Files.isDirectory(fileStoragePolicy.basePath())) {
            try (var files = Files.list(fileStoragePolicy.basePath())) {
                for (Path file : files.toList()) {
                    Files.delete(file);
                }
            }
        }
        mealIngredientRepo.deleteAll();
        ingredientRepo.deleteAll();
        unitRepo.deleteAll();
        typeRepo.deleteAll();
        mealRepo.deleteAll();
    }

    @Test
    public void addMealSuccess() {
        //given
        String mealName = "Omlet";
        Meal meal = getMeal(mealName, "Dania główne", "Jajka");
        //when
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        mapObjectToMap(body, meal);
        HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = restTemplate
                .postForEntity(URI.create(this.url + "meal/"), entity, String.class);
        Optional<MealEntity> optMeal = mealRepo.findByName(mealName);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertTrue(optMeal.isPresent());
    }

    @Test
    public void addMealFailureMealAlreadyExists() {
        //given
        String mealName = "Omlet";
        mealRepo.save(getMealEntity(mealName, "Dania główne"));
        Meal meal = getMeal(mealName, "Dania główne", "Jajka");
        //when
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        mapObjectToMap(body, meal);
        HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = restTemplate
                .postForEntity(URI.create(this.url + "meal/"), entity, String.class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    public void addMealFailureTypeNotFound() {
        //given
        String mealName = "Omlet";
        Meal meal = getMeal(mealName, "Dania główne", "Jajka");
        //when
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("typeId", 0);
        mapObjectToMap(body, meal);
        HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = restTemplate
                .postForEntity(URI.create(this.url + "meal/"), entity, String.class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    public void updateMealSuccess() {
        //given
        String mealName = "Omlet";
        String updatedName = "Jajecznica";
        Integer mealId = mealRepo.save(getMealEntity(mealName, "Dania główne")).getMealId();
        Meal meal = getMeal(updatedName, "Dania główne", "Jajka");
        //when
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        mapObjectToMap(body, meal);
        HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = restTemplate
                .exchange(this.url + "meal/" + mealId, HttpMethod.PATCH, entity, String.class);
        Optional<MealEntity> optMeal = mealRepo.findByName(updatedName);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertTrue(optMeal.isPresent());
    }

    @Test
    public void updateMealFailureMealAlreadyExists() {
        //given
        String mealName = "Omlet";
        String updatedName = "Jajecznica";
        mealRepo.save(getMealEntity(updatedName, "Dania główne"));
        Integer mealId = mealRepo.save(getMealEntity(mealName, "Dania główne")).getMealId();
        Meal meal = getMeal(updatedName, "Dania główne", "Jajka");
        //when
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        mapObjectToMap(body, meal);
        HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = restTemplate
                .exchange(this.url + "meal/" + mealId, HttpMethod.PATCH, entity, String.class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    public void updateMealFailureMealNotFound() {
        //given
        String mealName = "Omlet";
        String updatedName = "Jajecznica";
        mealRepo.save(getMealEntity(mealName, "Dania główne")).getMealId();
        Meal meal = getMeal(updatedName, "Dania główne", "Jajka");
        //when
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        mapObjectToMap(body, meal);
        HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = restTemplate
                .exchange(this.url + "meal/" + -1, HttpMethod.PATCH, entity, String.class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    public void deleteMealSuccess() {
        //given
        String mealName = "Omlet";
        Integer mealId = mealRepo.save(getMealEntity(mealName, "Dania główne")).getMealId();
        //when
        ResponseEntity<String> response = restTemplate
                .exchange(this.url + "meal/" + mealId, HttpMethod.DELETE, null, String.class);
        Optional<MealEntity> optMeal = mealRepo.findByName(mealName);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertFalse(optMeal.isPresent());
    }

    @Test
    public void deleteMealRemovesItsImage() throws IOException {
        //given
        MealEntity meal = getMealEntity("Omlet", "Dania główne");
        String filename = "delete-test-" + System.nanoTime() + ".jpg";
        meal.setImageKey(filename);
        File image = storedImage(filename);
        Integer mealId = mealRepo.save(meal).getMealId();
        //when
        ResponseEntity<String> response = restTemplate
                .exchange(this.url + "meal/" + mealId, HttpMethod.DELETE, null, String.class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertFalse(mealRepo.findById(mealId).isPresent());
        assertFalse(image.exists());
    }

    @Test
    public void deleteMealOnAMenuIsRefusedAndKeepsMealAndImage() throws IOException {
        //given
        MealEntity meal = getMealEntity("Omlet", "Dania główne");
        String filename = "delete-test-" + System.nanoTime() + ".jpg";
        meal.setImageKey(filename);
        File image = storedImage(filename);
        Integer mealId = mealRepo.save(meal).getMealId();
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);
        Integer menuId = transaction.execute(status -> menuRepo.save(MenuEntity.builder().season("Zima")
                .meals(new HashSet<>(Set.of(mealRepo.findById(mealId).orElseThrow()))).build()).getMenuId());
        try {
            //when
            ResponseEntity<String> response = restTemplate
                    .exchange(this.url + "meal/" + mealId, HttpMethod.DELETE, null, String.class);
            //then
            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(response.getBody()).contains("meal");
            assertTrue(mealRepo.findById(mealId).isPresent());
            assertTrue(image.exists());
        } finally {
            transaction.executeWithoutResult(status -> {
                MenuEntity menu = menuRepo.findById(menuId).orElseThrow();
                menu.getMeals().clear();
                menuRepo.delete(menu);
            });
            image.delete();
        }
    }

    @Test
    public void deleteMealFailureMealNotFound() {
        //given
        Integer mealId = 0;
        //when
        ResponseEntity<String> response = restTemplate
                .exchange(this.url + "meal/" + mealId, HttpMethod.DELETE, null, String.class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    public void validateOrdersAnswersPolishTextInUtf8() {
        //given
        List<Order> orders = List.of(new Order(0, 1, BigDecimal.TEN));
        HttpEntity<List<Order>> request = new HttpEntity<>(orders);
        //when
        ResponseEntity<byte[]> response = restTemplate
                .exchange(this.url + "meal/meals/1", HttpMethod.POST, request, byte[].class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getHeaders().getContentType())
                .isEqualTo(MediaType.parseMediaType("text/plain;charset=UTF-8"));
        assertThat(response.getBody())
                .isEqualTo("Posiłek o podanym identyfikatorze nie istnieje".getBytes(StandardCharsets.UTF_8));
    }

    private void mapObjectToMap(MultiValueMap<String, Object> body, Meal meal) {
        body.add("name", meal.getName());
        body.add("typeId", meal.getTypeId());
        body.add("price", meal.getPrice());
        body.add("image", getFile());
        body.add("ingredients", meal.getIngredients());
    }

    private MealEntity getMealEntity(String mealName, String typeName) {
        EasyRandom generator = new EasyRandom(getParameters());
        MealEntity meal = generator.nextObject(MealEntity.class);
        meal.setName(mealName);
        meal.setBest(false);
        meal.setType(getTypeEntity(typeName));
        meal.setPrice(BigDecimal.valueOf(20.5));
        meal.setMenus(null);
        meal.setIngredients(null);
        return meal;
    }

    private Meal getMeal(String name, String type, String ingredient) {
        return Meal.builder()
                .name(name)
                .typeId(getTypeEntity(type).getTypeId())
                .price(BigDecimal.valueOf(22.50))
                .image(null)
                .ingredients(getIngredient(ingredient))
                .build();
    }

    private ClassPathResource getFile() {
        return new ClassPathResource("test.jpg");
    }

    private String getIngredient(String ingredient) {
        try {
            return new JsonMapper().writeValueAsString(Collections.singletonList(Ingredient.builder()
                    .id(getIngredientEntity(ingredient).getIngredientId())
                    .name(ingredient)
                    .amount(BigDecimal.valueOf(40))
                    .unitId(getUnit("g").getUnitId())
                    .build()));
        } catch (JacksonException e) {
            throw new RuntimeException(e);
        }
    }

    private IngredientEntity getIngredientEntity(String ingredient) {
        Optional<Integer> optIngredient = ingredientRepo.getIngredientByName(ingredient);
        return optIngredient.map(integer -> ingredientRepo.findById(integer).get())
                .orElseGet(() -> ingredientRepo.save(IngredientEntity.builder()
                .name(ingredient)
                .build()));
    }

    private UnitEntity getUnit(String unit) {
        Optional<UnitEntity> optUnit = unitRepo.findByName(unit);
        return optUnit.orElseGet(() -> unitRepo.save(UnitEntity.builder()
                .name(unit)
                .build()));
    }

    private TypeEntity getTypeEntity(String typeName) {
        Optional<TypeEntity> optType = typeRepo.findByName(typeName);
        return optType.orElseGet(() -> typeRepo.save(TypeEntity.builder()
                .name(typeName)
                .build()));
    }

    @SuppressWarnings("unchecked")
    private EasyRandomParameters getParameters() {
        EasyRandomParameters parameters = new EasyRandomParameters();
        parameters.stringLengthRange(3, 3);
        parameters.collectionSizeRange(1, 3);
        parameters.excludeField(FieldPredicates.isAnnotatedWith(GeneratedValue.class));
        return parameters;
    }

    @Test
    public void aStoredImageIsServedFromTheMenuImageFolder() throws IOException {
        //given
        File image = storedImage("served-by-controller-test.jpg");
        Files.write(image.toPath(), new byte[]{1, 2, 3});
        //when
        ResponseEntity<byte[]> response = restTemplate
                .getForEntity(this.url + "image/served-by-controller-test.jpg", byte[].class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).containsExactly(1, 2, 3);
    }

    private File storedImage(String key) throws IOException {
        Files.createDirectories(fileStoragePolicy.basePath());
        return Files.createFile(fileStoragePolicy.basePath().resolve(key)).toFile();
    }
}
