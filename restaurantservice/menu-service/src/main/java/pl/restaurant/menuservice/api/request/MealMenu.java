package pl.restaurant.menuservice.api.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class MealMenu {
    @NotBlank(message = "errors.dish.nameRequired")
    private String meal;

    @NotNull(message = "errors.menu.required")
    @Min(value = 0, message = "errors.dish.invalid")
    private Integer menuId;
}
