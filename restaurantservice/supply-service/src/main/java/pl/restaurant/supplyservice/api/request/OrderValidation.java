package pl.restaurant.supplyservice.api.request;

import lombok.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class OrderValidation {
    @NotNull(message = "errors.dish.required")
    @Min(value = 0, message = "errors.dish.invalid")
    private Integer dishId;

    private String name;

    @NotNull(message = "errors.dish.amountRequired")
    @Min(value = 1, message = "errors.dish.amountNotPositive")
    private Integer amount;

    private List<@Valid IngredientView> ingredients;
}
