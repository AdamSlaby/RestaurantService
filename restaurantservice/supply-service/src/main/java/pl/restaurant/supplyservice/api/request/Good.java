package pl.restaurant.supplyservice.api.request;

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
public class Good {
    @NotNull(message = "errors.ingredient.required")
    @Min(value = 0, message = "errors.ingredient.invalid")
    private Integer ingredientId;

    @NotNull(message = "errors.ingredient.amountRequired")
    @Min(value = 0, message = "errors.ingredient.amountNegative")
    @Digits(integer = 5, fraction = 2, message = "errors.ingredient.amountInvalid")
    private BigDecimal quantity;

    @NotNull(message = "errors.unit.invalid")
    @Min(value = 0, message = "errors.unit.invalid")
    private Integer unitId;

    @NotNull(message = "errors.goods.unitNetPriceRequired")
    @Min(value = 0, message = "errors.goods.unitNetPriceNegative")
    @Digits(integer = 3, fraction = 2, message = "errors.goods.unitNetPriceInvalid")
    private BigDecimal unitNetPrice;

    @NotNull(message = "errors.order.discountRequired")
    @Min(value = 0, message = "errors.order.discountNegative")
    @Digits(integer = 4, fraction = 2, message = "errors.order.discountInvalid")
    private BigDecimal discount;

    @NotNull(message = "errors.goods.netPriceRequired")
    @Min(value = 0, message = "errors.goods.netPriceNegative")
    @Digits(integer = 5, fraction = 2, message = "errors.goods.netPriceInvalid")
    private BigDecimal netPrice;

    @NotNull(message = "errors.goods.taxTypeRequired")
    private TaxType taxType;

    @NotNull(message = "errors.goods.taxRequired")
    @Digits(integer = 4, fraction = 2, message = "errors.goods.taxInvalid")
    private BigDecimal taxPrice;
}
