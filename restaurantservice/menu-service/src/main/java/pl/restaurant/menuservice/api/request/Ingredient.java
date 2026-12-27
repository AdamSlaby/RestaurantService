package pl.restaurant.menuservice.api.request;

import lombok.*;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Ingredient {
    @NotNull(message = "errors.ingredient.required")
    private Integer id;

    @NotBlank(message = "errors.ingredient.nameRequired")
    @Size(max = 30, message = "errors.ingredient.nameTooLong")
    private String name;

    @NotNull(message = "errors.ingredient.amountRequired")
    @Digits(integer = 3, fraction = 2, message = "errors.ingredient.amountInvalid")
    @Min(value = 0, message = "errors.ingredient.amountNegative")
    private BigDecimal amount;

    @NotNull(message = "errors.unit.required")
    @Min(value = 0, message = "errors.unit.invalid")
    private Integer unitId;
}
