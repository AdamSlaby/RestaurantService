package pl.restaurant.supplyservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.expression.Operation;
import pl.restaurant.supplyservice.business.calculator.MassUnitCalculator;
import pl.restaurant.supplyservice.business.calculator.Result;
import pl.restaurant.supplyservice.business.calculator.UnitCalculator;
import pl.restaurant.supplyservice.business.calculator.VolumeUnitCalculator;
import pl.restaurant.supplyservice.data.entity.SupplyEntity;
import pl.restaurant.supplyservice.data.entity.UnitEntity;

import java.math.BigDecimal;
import java.math.RoundingMode;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

public class UnitCalculatorTest {

    @Test
    public void calculateMassUnitsSuccessAdd() {
        //given
        SupplyEntity supply = getSupply(BigDecimal.valueOf(101), "G");
        BigDecimal quantity = BigDecimal.valueOf(55);
        UnitEntity unit = getUnit("DAG");
        Operation operation = Operation.ADD;
        //when
        UnitCalculator calculator = new MassUnitCalculator();
        Result result = calculator.calculateUnits(supply, quantity, unit, operation);
        //then
        assertThat(result.getResult()).isEqualTo(BigDecimal.valueOf(65.1).setScale(3, RoundingMode.UNNECESSARY));
        assertThat(result.getUnit()).isEqualTo("DAG");
    }

    @Test
    public void calculateMassUnitsSuccessSubtract() {
        //given
        SupplyEntity supply = getSupply(BigDecimal.valueOf(1), "KG");
        BigDecimal quantity = BigDecimal.valueOf(90);
        UnitEntity unit = getUnit("DAG");
        Operation operation = Operation.SUBTRACT;
        //when
        UnitCalculator calculator = new MassUnitCalculator();
        Result result = calculator.calculateUnits(supply, quantity, unit, operation);
        //then
        assertThat(result.getResult()).isEqualTo(BigDecimal.valueOf(10).setScale(3, RoundingMode.UNNECESSARY));
        assertThat(result.getUnit()).isEqualTo("DAG");
    }

    @Test
    public void calculateMassUnitsFailure() {
        //given
        SupplyEntity supply = getSupply(BigDecimal.valueOf(1), "KG");
        BigDecimal quantity = BigDecimal.valueOf(90);
        UnitEntity unit = getUnit("DAG");
        Operation operation = Operation.DIVIDE;
        //when
        UnitCalculator calculator = new MassUnitCalculator();
        //then
        assertThrows(RuntimeException.class, () -> calculator.calculateUnits(supply, quantity, unit, operation));
    }

    @Test
    public void calculateVolumeUnitsSuccessAdd() {
        //given
        SupplyEntity supply = getSupply(BigDecimal.valueOf(552), "ML");
        BigDecimal quantity = BigDecimal.valueOf(555);
        UnitEntity unit = getUnit("ML");
        Operation operation = Operation.ADD;
        //when
        UnitCalculator calculator = new VolumeUnitCalculator();
        Result result = calculator.calculateUnits(supply, quantity, unit, operation);
        //then
        assertThat(result.getResult()).isEqualTo(BigDecimal.valueOf(1.107).setScale(3, RoundingMode.UNNECESSARY));
        assertThat(result.getUnit()).isEqualTo("L");
    }

    @Test
    public void calculateVolumeUnitsSuccessSubtract() {
        //given
        SupplyEntity supply = getSupply(BigDecimal.valueOf(1.05), "L");
        BigDecimal quantity = BigDecimal.valueOf(1);
        UnitEntity unit = getUnit("L");
        Operation operation = Operation.SUBTRACT;
        //when
        UnitCalculator calculator = new VolumeUnitCalculator();
        Result result = calculator.calculateUnits(supply, quantity, unit, operation);
        //then
        assertThat(result.getResult()).isEqualTo(BigDecimal.valueOf(50).setScale(3, RoundingMode.UNNECESSARY));
        assertThat(result.getUnit()).isEqualTo("ML");
    }

    @Test
    public void calculateVolumeUnitsFailure() {
        //given
        SupplyEntity supply = getSupply(BigDecimal.valueOf(1.05), "L");
        BigDecimal quantity = BigDecimal.valueOf(1);
        UnitEntity unit = getUnit("L");
        Operation operation = Operation.DIVIDE;
        //when
        UnitCalculator calculator = new VolumeUnitCalculator();
        //then
        assertThrows(RuntimeException.class, () -> calculator.calculateUnits(supply, quantity, unit, operation));
    }

    @Test
    void anEmptiedStockKeepsAUnitOfItsKind() {
        Result liquid = new VolumeUnitCalculator()
                .calculateUnits(getSupply(BigDecimal.valueOf(1), "L"), BigDecimal.valueOf(1000), getUnit("ML"), Operation.SUBTRACT);
        Result loose = new MassUnitCalculator()
                .calculateUnits(getSupply(BigDecimal.valueOf(1), "KG"), BigDecimal.valueOf(100), getUnit("DAG"), Operation.SUBTRACT);

        assertThat(liquid.getResult()).isZero();
        assertThat(liquid.getUnit()).isEqualTo("ML");
        assertThat(loose.getResult()).isZero();
        assertThat(loose.getUnit()).isEqualTo("G");
    }

    @Test
    void anAmountTooFineForTheLargestUnitIsKeptInASmallerOne() {
        Result result = new MassUnitCalculator()
                .calculateUnits(getSupply(BigDecimal.valueOf(2), "KG"), new BigDecimal("0.5"), getUnit("G"), Operation.SUBTRACT);

        assertThat(result.getResult()).isEqualByComparingTo("199.95");
        assertThat(result.getUnit()).isEqualTo("DAG");
    }

    @Test
    void anAmountBelowOneOfTheSmallestUnitStaysInIt() {
        Result result = new MassUnitCalculator()
                .calculateUnits(getSupply(BigDecimal.valueOf(1), "G"), new BigDecimal("0.5"), getUnit("G"), Operation.SUBTRACT);

        assertThat(result.getResult()).isEqualByComparingTo("0.5");
        assertThat(result.getUnit()).isEqualTo("G");
    }

    private SupplyEntity getSupply(BigDecimal quantity, String unit) {
        return SupplyEntity.builder()
                .quantity(quantity)
                .unit(getUnit(unit))
                .build();
    }

    private UnitEntity getUnit(String unit) {
        return UnitEntity.builder()
                .code(unit)
                .build();
    }
}
