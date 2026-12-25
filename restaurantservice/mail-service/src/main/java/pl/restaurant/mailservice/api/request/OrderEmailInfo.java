package pl.restaurant.mailservice.api.request;

import lombok.Builder;
import pl.restaurant.logging.Sensitive;

import java.math.BigDecimal;
import java.util.List;

@Builder
public record OrderEmailInfo(Long id, RestaurantShortInfo restaurantInfo, String name, String surname,
                             @Sensitive String email, @Sensitive String phoneNr, @Sensitive Address address,
                             Integer floor, String paymentMethod, List<OrderInfo> orders, BigDecimal price) {
}
