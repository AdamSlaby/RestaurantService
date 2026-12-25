package pl.restaurant.orderservice.api.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import pl.restaurant.orderservice.data.entity.PaymentMethod;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class OnlineOrder {
    @NotNull(message = "errors.restaurant.required")
    @Min(value = 0, message = "errors.restaurant.invalid")
    private Long restaurantId;

    @NotEmpty(message = "errors.name.required")
    @Pattern(regexp = "^(?=.{2,33}$)[\\p{L}\\p{M}]+([ '’-][\\p{L}\\p{M}]+)*$", message = "errors.name.invalid")
    private String name;

    @NotBlank(message = "errors.surname.required")
    @Pattern(regexp = "^(?=.{2,33}$)[\\p{L}\\p{M}]+([ '’-][\\p{L}\\p{M}]+)*$",
            message = "errors.surname.invalid")
    private String surname;

    @NotBlank(message = "errors.email.required")
    @Email(message = "errors.email.invalid")
    @Size(max = 30, message = "errors.email.tooLong")
    private String email;

    @NotBlank(message = "errors.phone.required")
    @Pattern(regexp = "^(?<!\\w)(\\(?(\\+|00)?48\\)?)?[ -]?\\d{3}[ -]?\\d{3}[ -]?\\d{3}(?!\\w)$",
            message = "errors.phone.invalid")
    private String phoneNr;

    @Valid
    private Address address;

    private Integer floor;

    @NotNull(message = "errors.order.paymentMethodRequired")
    private PaymentMethod paymentMethod;

    @NotEmpty(message = "errors.dish.required")
    private List<@Valid Order> orders;
}
