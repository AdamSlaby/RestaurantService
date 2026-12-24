package pl.restaurant.supplyservice.api.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class NewSupply {
    @NotNull(message = "errors.restaurant.required")
    @Min(value = 0, message = "errors.restaurant.invalid")
    private Long restaurantId;

    @NotBlank(message = "errors.ingredient.nameRequired")
    @Size(max = 30, message = "errors.ingredient.nameTooLong")
    private String ingredientName;

    @NotNull(message = "errors.ingredient.amountRequired")
    @Min(value = 0, message = "errors.ingredient.amountNegative")
    @Digits(integer = 6, fraction = 2, message = "errors.ingredient.amountInvalid")
    private BigDecimal quantity;

    @NotNull(message = "errors.unit.invalid")
    @Min(value = 0, message = "errors.unit.invalid")
    private Integer unitId;
}
