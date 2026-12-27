package pl.restaurant.orderservice.api.request;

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
public class Order {
    @NotNull(message = "errors.dish.required")
    @Min(value = 0, message = "errors.dish.invalid")
    private Integer dishId;

    @NotBlank(message = "errors.dish.nameRequired")
    @Size(max = 30, message = "errors.dish.nameTooLong")
    private String name;

    @NotNull(message = "errors.dish.amountRequired")
    @Min(value = 1, message = "errors.dish.amountNotPositive")
    private Integer amount;

    @NotNull(message = "errors.dish.priceRequired")
    @Digits(integer = 3, fraction = 2, message = "errors.dish.priceInvalid")
    @Min(value = 0, message = "errors.dish.priceNegative")
    private BigDecimal price;
}
