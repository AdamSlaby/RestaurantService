package pl.restaurant.supplyservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.supplyservice.business.exception.IncorrectDataAdvice;
import pl.restaurant.supplyservice.business.exception.InvalidNipException;
import pl.restaurant.supplyservice.business.exception.UnitMismatchException;
import pl.restaurant.supplyservice.business.exception.UnitNotFoundException;

import static java.util.Map.entry;
import static org.assertj.core.api.Assertions.assertThat;

class InvoiceErrorKeysTest {
    private final IncorrectDataAdvice advice = new IncorrectDataAdvice();

    @Test
    void aWrongTaxNumberIsNamedByItsField() {
        assertThat(advice.invalidNipHandler(new InvalidNipException("sellerNip")))
                .containsOnly(entry("sellerNip", "errors.invoice.nipInvalid"));
    }

    @Test
    void aRefusedUnitIsNamedByItsRow() {
        assertThat(advice.unitNotFoundHandler(new UnitNotFoundException("goods[1].unitId")))
                .containsOnly(entry("goods[1].unitId", "errors.unit.notFound"));
        assertThat(advice.unitMismatchHandler(new UnitMismatchException("goods[1].unitId")))
                .containsOnly(entry("goods[1].unitId", "errors.unit.mismatch"));
    }
}
