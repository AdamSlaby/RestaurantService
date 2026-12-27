package pl.restaurant.supplyservice.business.calculator;

import org.springframework.expression.Operation;
import pl.restaurant.supplyservice.data.entity.SupplyEntity;
import pl.restaurant.supplyservice.data.entity.UnitEntity;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;

public abstract class UnitCalculator {
    private static final int SCALE = 3;

    Map<String, BigDecimal> converter;

    public Result calculateUnits(SupplyEntity supply, BigDecimal quantity, UnitEntity unit, Operation operation) {
        BigDecimal result = getResult(supply, quantity, unit, operation).setScale(SCALE, RoundingMode.UNNECESSARY);
        String smallest = null;
        for (Map.Entry<String, BigDecimal> entry : converter.entrySet()) {
            smallest = entry.getKey();
            if (result.compareTo(entry.getValue()) >= 0 && fits(result, entry.getValue())) {
                return new Result(result.divide(entry.getValue(), RoundingMode.UNNECESSARY), smallest);
            }
        }
        return new Result(result, smallest);
    }

    private static boolean fits(BigDecimal result, BigDecimal unit) {
        return result.remainder(unit.movePointLeft(SCALE)).signum() == 0;
    }

    public boolean covers(SupplyEntity supply, BigDecimal quantity, UnitEntity unit) {
        return subtractUnits(supply, quantity, unit).signum() >= 0;
    }

    BigDecimal getResult(SupplyEntity supply, BigDecimal quantity, UnitEntity unit, Operation operation) {
        if (operation == Operation.ADD)
            return addUnits(supply, quantity, unit);
        if (operation == Operation.SUBTRACT)
            return subtractUnits(supply, quantity, unit);
        throw new RuntimeException("Operation not supported exception");
    }

    BigDecimal addUnits(SupplyEntity supply, BigDecimal quantity, UnitEntity unit) {
        return supply.getQuantity().multiply(converter.get(supply.getUnit().getCode()))
                .add(quantity.multiply(converter.get(unit.getCode())));
    }

    BigDecimal subtractUnits(SupplyEntity supply, BigDecimal quantity, UnitEntity unit) {
        return supply.getQuantity().multiply(converter.get(supply.getUnit().getCode()))
                .subtract(quantity.multiply(converter.get(unit.getCode())));
    }

    public boolean isUnit(UnitEntity unit) {
        return converter.containsKey(unit.getCode());
    }
}
