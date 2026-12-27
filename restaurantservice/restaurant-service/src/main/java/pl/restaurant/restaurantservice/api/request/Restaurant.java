package pl.restaurant.restaurantservice.api.request;

import lombok.*;
import pl.restaurant.restaurantservice.api.response.Table;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@Builder
@ToString
@AllArgsConstructor
@NoArgsConstructor
public class Restaurant {
    private Long restaurantId;

    @Valid
    private Address address;

    @NotBlank(message = "errors.email.required")
    @Email(message = "errors.email.invalid")
    @Size(max = 30, message = "errors.email.tooLong")
    private String email;

    @NotBlank(message = "errors.phone.required")
    @Pattern(regexp = "^(?<!\\w)(\\(?(\\+|00)?48\\)?)?[ -]?\\d{3}[ -]?\\d{3}[ -]?\\d{3}(?!\\w)$",
            message = "errors.phone.invalid")
    private String phoneNr;

    @NotNull(message = "errors.delivery.feeRequired")
    @Min(value = 0, message = "errors.delivery.feeNegative")
    @Digits(integer = 2, fraction = 2, message = "errors.delivery.feeInvalid")
    private BigDecimal deliveryFee;

    @NotNull(message = "errors.delivery.minimumRequired")
    @Min(value = 0, message = "errors.delivery.minimumNegative")
    @Digits(integer = 3, fraction = 2, message = "errors.delivery.minimumInvalid")
    private BigDecimal minimalDeliveryPrice;

    @NotEmpty(message = "errors.openingHours.required")
    @Size(min = 7, max = 7, message = "errors.openingHours.notSevenDays")
    private List<@Valid OpeningHour> openingHours;

    private List<@Valid Table> tables;
}
