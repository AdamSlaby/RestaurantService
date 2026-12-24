package pl.restaurant.supplyservice.unit;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import pl.restaurant.supplyservice.api.request.TaxType;
import pl.restaurant.supplyservice.business.service.TaxCheck;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class TaxCheckTest {
    private final TaxCheck taxCheck = new TaxCheck(() -> new BigDecimal("0.02"));

    @ParameterizedTest(name = "VAT {2} on {0} at {1} differs: {3}")
    @CsvSource({
            "100.00, A, 23.00, false",
            "100.00, B, 8.00, false",
            "100.00, C, 5.00, false",
            "100.00, D, 0.00, false",
            "100.00, E, 0.00, false",
            "12.34, A, 2.84, false",
            "12.34, A, 2.86, false",
            "12.34, A, 2.82, false",
            "12.34, A, 2.87, true",
            "12.34, A, 2.81, true",
            "100.00, C, 8.00, true",
            "100.00, D, 0.03, true"
    })
    void vatOutsideTheToleranceOfNetPriceTimesRateDiffers(BigDecimal netPrice, TaxType type, BigDecimal tax, boolean differs) {
        assertThat(taxCheck.differs(netPrice, type, tax)).isEqualTo(differs);
    }
}
