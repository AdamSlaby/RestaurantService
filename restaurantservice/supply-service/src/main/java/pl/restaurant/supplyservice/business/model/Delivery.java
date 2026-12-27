package pl.restaurant.supplyservice.business.model;

import java.math.BigDecimal;

public record Delivery(Integer ingredientId, BigDecimal quantity, Integer unitId) {
    public Delivery {
        quantity = quantity.stripTrailingZeros();
    }
}
