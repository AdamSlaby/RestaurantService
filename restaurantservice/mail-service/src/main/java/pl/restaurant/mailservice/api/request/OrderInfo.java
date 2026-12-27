package pl.restaurant.mailservice.api.request;

import java.math.BigDecimal;

public record OrderInfo(Integer dishId, String name, Integer amount, BigDecimal price) {
}
