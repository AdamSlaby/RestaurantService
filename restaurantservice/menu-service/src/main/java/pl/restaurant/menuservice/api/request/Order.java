package pl.restaurant.menuservice.api.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class Order {
    @NotNull(message = "errors.dish.required")
    @Min(value = 0, message = "errors.dish.invalid")
    private Integer dishId;

    @NotNull(message = "errors.dish.amountRequired")
    @Min(value = 1, message = "errors.dish.amountNotPositive")
    private Integer amount;

    @NotNull(message = "errors.dish.priceRequired")
    @Digits(integer = 3, fraction = 2, message = "errors.dish.priceInvalid")
    @Min(value = 0, message = "errors.dish.priceNegative")
    private BigDecimal price;
}
