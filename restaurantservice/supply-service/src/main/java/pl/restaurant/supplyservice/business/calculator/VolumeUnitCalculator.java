package pl.restaurant.supplyservice.business.calculator;

import java.math.BigDecimal;
import java.util.LinkedHashMap;

public class VolumeUnitCalculator extends UnitCalculator {
    public VolumeUnitCalculator() {
        this.converter = new LinkedHashMap<>();
        this.converter.put("L", BigDecimal.valueOf(1000.000));
        this.converter.put("ML", BigDecimal.valueOf(1.000));
    }
}
