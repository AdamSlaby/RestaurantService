package pl.restaurant.supplyservice.api.request;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Getter
@RequiredArgsConstructor
public enum TaxType {
    A(new BigDecimal("0.23")),
    B(new BigDecimal("0.08")),
    C(new BigDecimal("0.05")),
    D(BigDecimal.ZERO),
    E(BigDecimal.ZERO);

    private final BigDecimal rate;

    public BigDecimal taxOn(BigDecimal netPrice) {
        return netPrice.multiply(rate).setScale(2, RoundingMode.HALF_UP);
    }
}
