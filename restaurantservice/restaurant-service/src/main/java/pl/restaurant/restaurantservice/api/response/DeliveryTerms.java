package pl.restaurant.restaurantservice.api.response;

import java.math.BigDecimal;

public record DeliveryTerms(BigDecimal deliveryFee, BigDecimal minimalDeliveryPrice) {
}
