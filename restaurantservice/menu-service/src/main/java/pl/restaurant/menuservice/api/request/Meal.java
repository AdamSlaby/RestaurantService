package pl.restaurant.menuservice.api.request;

import lombok.*;
import org.springframework.web.multipart.MultipartFile;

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
public class Meal {
    @NotBlank(message = "errors.dish.nameRequired")
    @Size(max = 30, message = "errors.dish.nameTooLong")
    private String name;

    @NotNull(message = "errors.dishType.required")
    @Min(value = 0, message = "errors.dishType.invalid")
    private Integer typeId;

    @NotNull(message = "errors.dish.priceRequired")
    @Digits(integer = 3, fraction = 2, message = "errors.dish.priceInvalid")
    private BigDecimal price;

    private MultipartFile image;

    private String ingredients;
}
