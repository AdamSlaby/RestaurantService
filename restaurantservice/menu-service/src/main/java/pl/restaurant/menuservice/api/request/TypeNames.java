package pl.restaurant.menuservice.api.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TypeNames(
        @NotBlank(message = "errors.dishType.nameRequired")
        @Size(max = 15, message = "errors.dishType.nameTooLong")
        String namePl,

        @NotBlank(message = "errors.dishType.nameRequired")
        @Size(max = 15, message = "errors.dishType.nameTooLong")
        String nameEn) {
}
