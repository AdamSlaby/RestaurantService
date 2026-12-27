package pl.restaurant.supplyservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.supplyservice.business.calculator.CalculateUnitCreator;
import pl.restaurant.supplyservice.business.calculator.MassUnitCalculator;
import pl.restaurant.supplyservice.business.calculator.UnitCalculator;
import pl.restaurant.supplyservice.business.calculator.VolumeUnitCalculator;
import pl.restaurant.supplyservice.data.entity.UnitEntity;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

public class CalculateUnitCreatorTest {

    @Test
    public void createMassUnitCalculatorSuccess() {
        //given
        UnitEntity unit = UnitEntity.builder()
                .code("KG")
                .build();
        UnitEntity unit2 = UnitEntity.builder()
                .code("G")
                .build();
        //when
        CalculateUnitCreator creator = new CalculateUnitCreator();
        UnitCalculator unitCalculator = creator.create(unit, unit2);
        //then
        assertTrue(unitCalculator instanceof MassUnitCalculator);
    }

    @Test
    public void createVolumeUnitCalculatorSuccess() {
        //given
        UnitEntity unit = UnitEntity.builder()
                .code("L")
                .build();
        UnitEntity unit2 = UnitEntity.builder()
                .code("ML")
                .build();
        //when
        CalculateUnitCreator creator = new CalculateUnitCreator();
        UnitCalculator unitCalculator = creator.create(unit, unit2);
        //then
        assertTrue(unitCalculator instanceof VolumeUnitCalculator);
    }

    @Test
    public void createUnitCalculatorFailureTwoDifferentUnits() {
        //given
        UnitEntity unit = UnitEntity.builder()
                .code("KG")
                .build();
        UnitEntity unit2 = UnitEntity.builder()
                .code("ML")
                .build();
        //when
        CalculateUnitCreator creator = new CalculateUnitCreator();
        //then
        assertThrows(RuntimeException.class, () -> creator.create(unit, unit2));
    }

    @Test
    public void createUnitCalculatorFailureUnknownUnits() {
        //given
        UnitEntity unit = UnitEntity.builder()
                .code("cm")
                .build();
        UnitEntity unit2 = UnitEntity.builder()
                .code("mm")
                .build();
        //when
        CalculateUnitCreator creator = new CalculateUnitCreator();
        //then
        assertThrows(RuntimeException.class, () -> creator.create(unit, unit2));
    }
}
