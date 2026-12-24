package pl.restaurant.employeeservice.api.request;

import lombok.*;
import pl.restaurant.logging.Sensitive;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Address {
    @Sensitive
    @NotBlank(message = "errors.address.cityRequired")
    @Pattern(regexp = "^(?=.{3,57}$)[\\p{L}\\p{M}]+((\\. |[ '-])[\\p{L}\\p{M}]+)*$",
            message = "errors.address.cityInvalid")
    private String city;

    @Sensitive
    @NotBlank(message = "errors.address.streetRequired")
    @Pattern(regexp = "^[0-9\\p{L}\\p{M}'. -]{3,57}$", message = "errors.address.streetInvalid")
    private String street;

    @Sensitive
    @NotBlank(message = "errors.address.houseNrRequired")
    @Pattern(regexp = "^([1-9]\\d*(?:[ -]?(?:[a-zA-Z]+|[0-9]\\d*))?)$", message = "errors.address.houseNrInvalid")
    @Size(max = 5, message = "errors.address.houseNrTooLong")
    private String houseNr;

    @Sensitive
    @NotBlank(message = "errors.address.flatNrRequired")
    @Pattern(regexp = "^[1-9]\\d{0,3}$", message = "errors.address.flatNrInvalid")
    private String flatNr;

    @Sensitive
    @NotBlank(message = "errors.address.postcodeRequired")
    @Pattern(regexp = "^\\d{2}-\\d{3}$", message = "errors.address.postcodeInvalid")
    private String postcode;
}
