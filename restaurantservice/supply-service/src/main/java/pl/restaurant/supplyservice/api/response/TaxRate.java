package pl.restaurant.supplyservice.api.response;

import pl.restaurant.supplyservice.api.request.TaxType;

import java.math.BigDecimal;

public record TaxRate(TaxType type, BigDecimal rate) {
}
