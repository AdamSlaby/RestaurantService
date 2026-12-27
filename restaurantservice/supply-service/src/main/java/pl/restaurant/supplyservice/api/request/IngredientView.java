package pl.restaurant.supplyservice.api.request;

import lombok.*;
import pl.restaurant.supplyservice.api.response.Unit;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class IngredientView {
    @NotNull(message = "errors.ingredient.required")
    @Min(value = 0, message = "errors.ingredient.invalid")
    private Integer id;

    private String name;

    @NotNull(message = "errors.ingredient.amountRequired")
    @Min(value = 0, message = "errors.ingredient.amountNegative")
    @Digits(integer = 6, fraction = 2, message = "errors.ingredient.amountInvalid")
    private BigDecimal amount;

    @Valid
    private Unit unit;
}
