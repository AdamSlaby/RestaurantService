package pl.restaurant.orderservice.api.request;

import lombok.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class RestaurantOrder {
    @NotNull(message = "errors.restaurant.required")
    @Min(value = 0, message = "errors.restaurant.invalid")
    private Long restaurantId;

    @NotNull(message = "errors.table.required")
    @Min(value = 1, message = "errors.table.notPositive")
    private Long tableId;

    private List<@Valid Order> orders;

    @NotNull(message = "errors.order.priceRequired")
    @Digits(integer = 5, fraction = 2, message = "errors.order.priceInvalid")
    @Min(value = 0, message = "errors.order.priceNegative")
    private BigDecimal price;
}
