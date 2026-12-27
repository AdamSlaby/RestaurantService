package pl.restaurant.supplyservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.expression.Operation;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.supplyservice.api.mapper.SupplyMapper;
import pl.restaurant.supplyservice.api.mapper.UnitMapper;
import pl.restaurant.supplyservice.api.request.*;
import pl.restaurant.supplyservice.business.model.Delivery;
import pl.restaurant.supplyservice.business.calculator.CalculateUnitCreator;
import pl.restaurant.supplyservice.business.calculator.Creator;
import pl.restaurant.supplyservice.business.calculator.Result;
import pl.restaurant.supplyservice.business.calculator.UnitCalculator;
import pl.restaurant.supplyservice.business.exception.*;
import pl.restaurant.supplyservice.data.entity.RestaurantIngredientId;
import pl.restaurant.supplyservice.data.entity.SupplyEntity;
import pl.restaurant.supplyservice.data.entity.UnitEntity;
import pl.restaurant.supplyservice.data.repository.SupplyRepo;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class SupplyServiceImpl implements SupplyService {
    private static final String SOLD_OUT = "errors.dish.soldOut";
    private static final String UNIT_MISMATCH = "errors.unit.mismatch";

    private SupplyRepo supplyRepo;
    private UnitService unitService;
    private MenuServiceClient menuClientService;
    private RestaurantServiceClient restaurantService;
    private RestaurantAccess restaurantAccess;

    @Override
    public void addSupplyValue(Long restaurantId, Good good, UnitEntity unit, String fieldName) {
        SupplyEntity supply = supplyRepo
                .getByRestaurantIngredientId(new RestaurantIngredientId(restaurantId, good.getIngredientId()))
                .orElseThrow(SupplyNotFoundException::new);
        Creator<UnitCalculator, UnitEntity> creator = new CalculateUnitCreator();
        try {
            UnitCalculator unitCalculator = creator.create(supply.getUnit(), unit);
            Result result = unitCalculator.calculateUnits(supply, good.getQuantity(), unit, Operation.ADD);
            supply.setQuantity(result.getResult());
            supply.setUnit(unitService.getUnit(result.getUnit()));
            supplyRepo.save(supply);
        } catch (RuntimeException ex) {
            throw new UnitMismatchException(fieldName);
        }
    }

    @Override
    @Transactional
    public void takeBack(Long restaurantId, Delivery delivery) {
        UnitEntity unit = unitService.getUnit(delivery.unitId(), "unitId");
        supplyRepo.getByRestaurantIngredientId(new RestaurantIngredientId(restaurantId, delivery.ingredientId()))
                .filter(supply -> isConvertible(supply.getUnit(), unit))
                .ifPresent(supply -> takeBack(supply, delivery.quantity(), unit));
    }

    private void takeBack(SupplyEntity supply, BigDecimal quantity, UnitEntity unit) {
        UnitCalculator calculator = new CalculateUnitCreator().create(supply.getUnit(), unit);
        if (calculator.covers(supply, quantity, unit)) {
            Result left = calculator.calculateUnits(supply, quantity, unit, Operation.SUBTRACT);
            supply.setQuantity(left.getResult());
            supply.setUnit(unitService.getUnit(left.getUnit()));
        } else {
            supply.setQuantity(BigDecimal.ZERO);
        }
        supplyRepo.save(supply);
    }

    private static boolean isConvertible(UnitEntity stored, UnitEntity delivered) {
        try {
            new CalculateUnitCreator().create(stored, delivered);
            return true;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    @Override
    public List<SupplyInfo> getAllSupplies(Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return supplyRepo.getAllSupplies(restaurantId);
    }

    @Override
    @Transactional
    public void updateSupply(SupplyInfo supply) {
        restaurantAccess.check(supply.getRestaurantId());
        SupplyEntity supplyEntity = supplyRepo.findById(new RestaurantIngredientId(supply.getRestaurantId(),
                        supply.getIngredientId()))
                .orElseThrow(SupplyNotFoundException::new);
        UnitEntity unit = unitService
                .getUnit(supply.getUnitId(), "unitId");
        supplyEntity.setQuantity(supply.getQuantity());
        supplyEntity.setUnit(unit);
        supplyRepo.save(supplyEntity);
    }

    @Override
    public SupplyInfo addSupply(NewSupply supply, String authorization) {
        restaurantAccess.check(supply.getRestaurantId());
        Integer ingredientId = menuClientService
                .getIngredient(supply.getIngredientName(), authorization);
        if (!restaurantService.isRestaurantExist(supply.getRestaurantId()))
            throw new RestaurantNotFoundException();
        if (supplyRepo.existsById(new RestaurantIngredientId(supply.getRestaurantId(), ingredientId)))
            throw new SupplyAlreadyExistsException();
        UnitEntity unit = unitService.getUnit(supply.getUnitId(), "unitId");
        return SupplyMapper.mapDataToInfo(supplyRepo.save(SupplyMapper.mapObjectToData(supply, unit, ingredientId)), unit);
    }

    @Override
    @Transactional
    public void updateSupplies(Long restaurantId, List<OrderValidation> orders) {
        Map<Integer, SupplyEntity> supplies = getSuppliesMapIn(restaurantId, orders);
        for (int i = 0; i < orders.size(); i++) {
            checkSupplies(supplies, orders.get(i), true, dishField(i));
        }
    }

    @Override
    public void checkSupplies(Long restaurantId, OrderValidation order) {
        List<RestaurantIngredientId> ids = order.getIngredients().stream()
                .map(ingredient -> new RestaurantIngredientId(restaurantId, ingredient.getId()))
                .collect(Collectors.toList());
        Map<Integer, SupplyEntity> supplies = supplyRepo.getAllByRestaurantIngredientIdIn(ids).stream()
                .collect(Collectors.toMap(k -> k.getRestaurantIngredientId().getIngredientId(), v -> v));
        checkSupplies(supplies, order, false, "message");
    }

    @Override
    @Transactional
    public void rollbackOrderSupplies(Long restaurantId, List<OrderValidation> orders) {
        Map<Integer, SupplyEntity> supplies = getSuppliesMapIn(restaurantId, orders);
        for (int i = 0; i < orders.size(); i++) {
            OrderValidation order = orders.get(i);
            for (IngredientView ingredient : order.getIngredients()) {
                SupplyEntity supply = supplies.get(ingredient.getId());
                Creator<UnitCalculator, UnitEntity> creator = new CalculateUnitCreator();
                UnitEntity unit = UnitMapper.mapObjectToData(ingredient.getUnit());
                BigDecimal quantity = ingredient.getAmount().multiply(BigDecimal.valueOf(order.getAmount()));
                try {
                    UnitCalculator unitCalculator = creator.create(supply.getUnit(), unit);
                    Result result = unitCalculator.calculateUnits(supply, quantity, unit, Operation.ADD);
                    supply.setQuantity(result.getResult());
                    supply.setUnit(unitService.getUnit(result.getUnit()));
                    supplyRepo.save(supply);
                } catch (RuntimeException ex) {
                    throw new SupplyErrorException(dishField(i), UNIT_MISMATCH);
                }
            }
        }
    }

    private void checkSupplies(Map<Integer, SupplyEntity> supplies, OrderValidation order, boolean update,
                               String fieldName) {
        for (IngredientView ingredient : order.getIngredients()) {
            SupplyEntity supply = supplies.get(ingredient.getId());
            if (supply == null) {
                throw new SupplyErrorException(fieldName, SOLD_OUT);
            }
            Result result = leftAfter(supply, ingredient, order.getAmount(), fieldName);
            if (result.getResult().compareTo(BigDecimal.ZERO) < 0) {
                throw new SupplyErrorException(fieldName, SOLD_OUT);
            }
            if (update) {
                store(supply, result, fieldName);
            }
        }
    }

    private void store(SupplyEntity supply, Result result, String fieldName) {
        try {
            supply.setQuantity(result.getResult());
            supply.setUnit(unitService.getUnit(result.getUnit()));
            supplyRepo.save(supply);
        } catch (UnitNotFoundException ex) {
            throw new SupplyErrorException(fieldName, UNIT_MISMATCH);
        }
    }

    private static Result leftAfter(SupplyEntity supply, IngredientView ingredient, int portions, String fieldName) {
        UnitEntity unit = UnitMapper.mapObjectToData(ingredient.getUnit());
        BigDecimal quantity = ingredient.getAmount().multiply(BigDecimal.valueOf(portions));
        try {
            return new CalculateUnitCreator().create(supply.getUnit(), unit)
                    .calculateUnits(supply, quantity, unit, Operation.SUBTRACT);
        } catch (RuntimeException ex) {
            throw new SupplyErrorException(fieldName, UNIT_MISMATCH);
        }
    }

    private static String dishField(int index) {
        return "orders[" + index + "].dishId";
    }

    private Map<Integer, SupplyEntity> getSuppliesMapIn(Long restaurantId, List<OrderValidation> orders) {
        List<RestaurantIngredientId> ids = new ArrayList<>();
        orders.forEach(order -> ids.addAll(order.getIngredients().stream()
                .map(ingredient -> new RestaurantIngredientId(restaurantId, ingredient.getId()))
                .collect(Collectors.toList())));
        return supplyRepo.getAllByRestaurantIngredientIdIn(ids).stream()
                .collect(Collectors.toMap(k -> k.getRestaurantIngredientId().getIngredientId(), v -> v));
    }
}
