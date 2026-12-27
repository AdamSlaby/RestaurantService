package pl.restaurant.supplyservice.api.response;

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
public class Unit {
    @NotNull(message = "errors.unit.invalid")
    @Min(value = 0, message = "errors.unit.invalid")
    private Integer id;
    @NotBlank(message = "errors.unit.invalid")
    private String code;

    private String name;
}
