package pl.restaurant.menuservice.business.service;

import tools.jackson.databind.json.JsonMapper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.multipart.MultipartFile;
import pl.restaurant.dictionary.Language;
import pl.restaurant.dictionary.RequestLanguage;
import pl.restaurant.menuservice.api.mapper.MealIngredientMapper;
import pl.restaurant.menuservice.api.mapper.MealMapper;
import pl.restaurant.menuservice.api.request.*;
import pl.restaurant.menuservice.api.response.*;
import pl.restaurant.menuservice.business.exception.ColumnNotFoundException;
import pl.restaurant.menuservice.business.exception.meal.CannotDeserializeIngredientsException;
import pl.restaurant.menuservice.business.exception.meal.MealAlreadyExistsException;
import pl.restaurant.menuservice.business.exception.meal.MealNotFoundException;
import pl.restaurant.menuservice.business.exception.meal.MealOnMenuException;
import pl.restaurant.menuservice.business.exception.type.TypeNotFoundException;
import pl.restaurant.menuservice.business.service.client.OrderServiceClient;
import pl.restaurant.menuservice.business.service.client.SupplyServiceClient;
import pl.restaurant.menuservice.data.entity.MealEntity;
import pl.restaurant.menuservice.data.entity.MealIngredientEntity;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.repository.MealIngredientRepo;
import pl.restaurant.menuservice.data.repository.MealRepo;
import pl.restaurant.menuservice.data.repository.TypeRepo;
import tools.jackson.core.JacksonException;
import org.springframework.transaction.annotation.Transactional;
import pl.restaurant.filestorage.FileStorageException;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.filestorage.ImageStore;
import pl.restaurant.filestorage.RejectedFileException;
import pl.restaurant.menuservice.business.exception.image.CannotSaveImageException;
import pl.restaurant.menuservice.business.exception.image.IncorrectImageException;
import pl.restaurant.menuservice.business.exception.image.IncorrectImageExtensionException;
import pl.restaurant.menuservice.business.exception.image.InvalidImageSizeException;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Validated
public class MealServiceImpl implements MealService {
    private static final JsonMapper MAPPER = JsonMapper.builderWithJackson2Defaults().build();
    private final static int AMOUNT = 10;
    private final static int BEST_MEALS_AMOUNT = 7;

    private MealRepo mealRepo;
    private MealIngredientRepo mealIngredientRepo;
    private IngredientService ingredientService;
    private UnitService unitService;
    private SupplyServiceClient supplyClient;
    private TypeRepo typeRepo;
    private RequestLanguage requestLanguage;
    private MenuService menuService;
    private OrderServiceClient orderClient;
    private ImageStore imageStore;
    private FileStoragePolicy fileStoragePolicy;

    public MealServiceImpl(MealRepo mealRepo, MealIngredientRepo mealIngredientRepo,
                           IngredientService ingredientService, UnitService unitService,
                           SupplyServiceClient supplyClient,
                           TypeRepo typeRepo, RequestLanguage requestLanguage,
                           MenuService menuService, OrderServiceClient orderClient,
                           ImageStore imageStore, FileStoragePolicy fileStoragePolicy) {
        this.mealRepo = mealRepo;
        this.mealIngredientRepo = mealIngredientRepo;
        this.ingredientService = ingredientService;
        this.unitService = unitService;
        this.supplyClient = supplyClient;
        this.typeRepo = typeRepo;
        this.requestLanguage = requestLanguage;
        this.menuService = menuService;
        this.orderClient = orderClient;
        this.imageStore = imageStore;
        this.fileStoragePolicy = fileStoragePolicy;
    }

    @Override
    public MealInfo getMealInfo(Integer mealId) {
        MealEntity mealEntity = mealRepo.findById(mealId)
                .orElseThrow(MealNotFoundException::new);
        List<MealIngredientEntity> ingredients = mealIngredientRepo.findByMeal(mealEntity);
        return MealMapper.mapDataToInfo(mealEntity, ingredients,
                fileStoragePolicy.publicUrl(mealEntity.getImageKey()), unitService.getUnitNames());
    }

    @Override
    public List<DishListView> getAllMealsFromMenu() {
        return menuService.getAllDishesFromMenu();
    }

    @Override
    public MealListView getMeals(MealFilters filters) {
        Pageable pageable = mapSortEventToPageable(filters);
        Page<MealShortInfo> page = mealRepo.getMeals(filters.getMealName(), filters.getTypeId(),
                requestLanguage.current().name(), pageable);
        return new MealListView(page.getTotalElements(), page.getContent());
    }

    @Override
    public List<Dish> getBestMeals() {
        Pageable pageable = PageRequest.of(0, BEST_MEALS_AMOUNT);
        List<MealEntity> meals = mealRepo.findAllByIsBest(true, pageable);
        return meals.stream()
                .map(MealMapper::mapDataToDish)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void addMeal(Meal meal) {
        List<Ingredient> ingredients = deserializeStringToList(meal.getIngredients());
        if (mealRepo.existsByName(meal.getName()))
            throw new MealAlreadyExistsException();
        requireImage(meal.getImage());
        String imageKey = storeImage(meal.getImage());
        TypeEntity type = typeRepo.findById(meal.getTypeId())
                .orElseThrow(TypeNotFoundException::new);
        MealEntity mealEntity = mealRepo.save(MealMapper.mapObjectToData(meal, type, imageKey));
        for (int i = 0; i < ingredients.size(); i++)
            ingredientService.addIngredientsForMeal(ingredients, mealEntity, i);
    }

    @Override
    @Transactional
    public void updateMeal(Integer mealId, Meal meal) {
        List<Ingredient> ingredients = deserializeStringToList(meal.getIngredients());
        MealEntity mealEntity = mealRepo.findById(mealId)
                .orElseThrow(MealNotFoundException::new);
        if (mealRepo.existsByName(meal.getName()) && !mealEntity.getName().equals(meal.getName()))
            throw new MealAlreadyExistsException();
        mealIngredientRepo.deleteAllByMeal(mealEntity);
        TypeEntity type = typeRepo.findById(meal.getTypeId())
                .orElseThrow(TypeNotFoundException::new);
        mealEntity.setName(meal.getName());
        mealEntity.setPrice(meal.getPrice());
        mealEntity.setType(type);
        for (int i = 0; i < ingredients.size(); i++)
            ingredientService.addIngredientsForMeal(ingredients, mealEntity, i);
        if (meal.getImage() != null)
            updateMealImage(meal, mealEntity);
        mealRepo.save(mealEntity);
    }

    @Override
    @Transactional
    public void deleteMeal(Integer mealId) {
        MealEntity mealEntity = mealRepo.findById(mealId)
                .orElseThrow(MealNotFoundException::new);
        if (mealEntity.getMenus() != null && !mealEntity.getMenus().isEmpty()) {
            throw new MealOnMenuException();
        }
        mealIngredientRepo.deleteAllByMeal(mealEntity);
        mealRepo.delete(mealEntity);
        imageStore.deleteAfterCommit(mealEntity.getImageKey());
    }

    @Override
    public String validateOrders(Long restaurantId, List<Order> orders, String authHeader) {
        Map<String, String> unitNames = unitService.getUnitNames();
        List<Integer> ids = orders.stream().map(Order::getDishId).collect(Collectors.toList());
        Map<Integer, MealEntity> meals = mealRepo.getAllByMealIdIn(ids).stream()
                .collect(Collectors.toMap(MealEntity::getMealId, v -> v));
        List<OrderValidation> orderList = new ArrayList<>();
        if (meals.size() != orders.size())
            return "errors.dish.notFound";
        for (int i = 0; i < orders.size(); i++) {
            Order order = orders.get(i);
            MealEntity mealEntity = meals.get(order.getDishId());
            if (mealEntity.getPrice().multiply(BigDecimal.valueOf(order.getAmount())).compareTo(order.getPrice()) != 0)
                return "errors.dish.priceInvalid";
            orderList.add(OrderValidation.builder()
                    .dishId(order.getDishId())
                    .name(mealEntity.getName())
                    .amount(order.getAmount())
                    .ingredients(mealEntity.getIngredients().stream()
                            .map(ingredient -> MealIngredientMapper.mapDataToView(ingredient, unitNames))
                            .collect(Collectors.toList()))
                    .build());
        }
        supplyClient.updateSupplies(restaurantId, orderList, authHeader);
        return null;
    }

    @Override
    public void validateOrder(Long restaurantId, Order order) {
        Map<String, String> unitNames = unitService.getUnitNames();
        MealEntity mealEntity = mealRepo.getByMealId(order.getDishId())
                .orElseThrow(MealNotFoundException::new);
        OrderValidation orderValidation = OrderValidation.builder()
                .dishId(order.getDishId())
                .name(mealEntity.getName())
                .amount(order.getAmount())
                .ingredients(mealEntity.getIngredients().stream()
                        .map(ingredient -> MealIngredientMapper.mapDataToView(ingredient, unitNames))
                        .collect(Collectors.toList()))
                .build();
        supplyClient.checkSupplies(restaurantId, orderValidation);
    }

    @Override
    public void rollbackOrderSupplies(Long restaurantId, List<Order> orders, String authHeader) {
        Map<String, String> unitNames = unitService.getUnitNames();
        List<Integer> ids = orders.stream().map(Order::getDishId).collect(Collectors.toList());
        Map<Integer, MealEntity> meals = mealRepo.getAllByMealIdIn(ids).stream()
                .collect(Collectors.toMap(MealEntity::getMealId, meal -> meal));
        List<OrderValidation> orderList = new ArrayList<>();
        for (Order order : orders) {
            MealEntity mealEntity = meals.get(order.getDishId());
            orderList.add(OrderValidation.builder()
                    .dishId(order.getDishId())
                    .name(mealEntity.getName())
                    .amount(order.getAmount())
                    .ingredients(mealEntity.getIngredients().stream()
                            .map(ingredient -> MealIngredientMapper.mapDataToView(ingredient, unitNames))
                            .collect(Collectors.toList()))
                    .build());
        }
        supplyClient.rollbackOrderSupplies(restaurantId, orderList, authHeader);
    }

    @Scheduled(cron = "${app.meal-ranking.cron}", zone = "${app.time.zone}")
    @Transactional(propagation = Propagation.REQUIRED)
    public void updateMostPopularMeals() {
        List<Integer> mostPopularMeals = orderClient.getMostPopularMeals();
        mealRepo.updateAllMealBestStatus(false);
        mealRepo.updateMealBestStatusIn(mostPopularMeals, true);
    }

    private Pageable mapSortEventToPageable(MealFilters filters) {
        if (filters.getSortEvent() == null) {
            return PageRequest.of(filters.getPageNr(), AMOUNT);
        } else {
            try {
                String column = filters.getSortEvent().getColumn();
                MealEntity.class.getDeclaredField(column);
                if (column.equals("type"))
                    column = requestLanguage.current() == Language.EN ? "type.nameEn" : "type.namePl";
                if (filters.getSortEvent().getDirection().equals(SortDirection.ASC))
                    return PageRequest.of(filters.getPageNr(), AMOUNT, Sort.by(Sort.Direction.ASC, column));
                else if (filters.getSortEvent().getDirection().equals(SortDirection.DESC)) {
                    return PageRequest.of(filters.getPageNr(), AMOUNT, Sort.by(Sort.Direction.DESC, column));
                } else
                    return PageRequest.of(filters.getPageNr(), AMOUNT, Sort.by(column));
            } catch (NoSuchFieldException e) {
                throw new ColumnNotFoundException();
            }
        }
    }

    private void updateMealImage(Meal meal, MealEntity mealEntity) {
        String imageKey = storeImage(meal.getImage());
        imageStore.deleteAfterCommit(mealEntity.getImageKey());
        mealEntity.setImageKey(imageKey);
    }

    private void requireImage(MultipartFile image) {
        if (image == null) {
            throw new IncorrectImageException();
        }
    }

    private String storeImage(MultipartFile image) {
        try {
            return imageStore.storeForTransaction(image.getInputStream());
        } catch (RejectedFileException ex) {
            throw switch (ex.reason()) {
                case EMPTY -> new IncorrectImageException();
                case TOO_LARGE -> new InvalidImageSizeException();
                case TYPE_NOT_ALLOWED -> new IncorrectImageExtensionException();
            };
        } catch (IOException | FileStorageException ex) {
            throw new CannotSaveImageException();
        }
    }

    private List<Ingredient> deserializeStringToList(String json) {
        try {
            List<Ingredient> ingredients = Arrays.asList(MAPPER.readValue(json, Ingredient[].class));
            return ingredients;
        } catch (JacksonException e) {
            throw new CannotDeserializeIngredientsException();
        }
    }
}
