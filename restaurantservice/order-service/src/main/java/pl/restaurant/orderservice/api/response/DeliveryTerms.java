package pl.restaurant.orderservice.api.response;

import java.math.BigDecimal;

public record DeliveryTerms(BigDecimal deliveryFee, BigDecimal minimalDeliveryPrice) {
}
