package pl.restaurant.supplyservice.api.request;

import lombok.*;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class SupplyInfo {
    @NotNull(message = "errors.restaurant.required")
    @Min(value = 0, message = "errors.restaurant.invalid")
    private Long restaurantId;

    @NotNull(message = "errors.ingredient.required")
    @Min(value = 0, message = "errors.ingredient.invalid")
    private Integer ingredientId;

    @NotNull(message = "errors.ingredient.amountRequired")
    @Min(value = 0, message = "errors.ingredient.amountNegative")
    @Digits(integer = 6, fraction = 3, message = "errors.ingredient.amountInvalid")
    private BigDecimal quantity;

    @NotNull(message = "errors.unit.invalid")
    @Min(value = 0, message = "errors.unit.invalid")
    private Integer unitId;
}
