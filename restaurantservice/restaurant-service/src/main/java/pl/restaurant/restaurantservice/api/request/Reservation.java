package pl.restaurant.restaurantservice.api.request;

import lombok.*;
import pl.restaurant.logging.Sensitive;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Reservation {
    @NotNull(message = "errors.restaurant.required")
    @Min(value = 1, message = "errors.restaurant.invalid")
    private Long restaurantId;

    @NotEmpty(message = "errors.name.required")
    @Pattern(regexp = "^(?=.{2,33}$)[\\p{L}\\p{M}]+([ '’-][\\p{L}\\p{M}]+)*$", message = "errors.name.invalid")
    private String name;

    @NotBlank(message = "errors.surname.required")
    @Pattern(regexp = "^(?=.{2,33}$)[\\p{L}\\p{M}]+([ '’-][\\p{L}\\p{M}]+)*$",
            message = "errors.surname.invalid")
    private String surname;

    @Sensitive
    @NotBlank(message = "errors.phone.required")
    @Pattern(regexp = "^(?<!\\w)(\\(?(\\+|00)?48\\)?)?[ -]?\\d{3}[ -]?\\d{3}[ -]?\\d{3}(?!\\w)$",
            message = "errors.phone.invalid")
    private String phoneNr;

    @Sensitive
    @NotBlank(message = "errors.email.required")
    @Email(message = "errors.email.invalid")
    @Size(max = 30, message = "errors.email.tooLong")
    private String email;

    @NotNull(message = "errors.reservation.dateRequired")
    @Future(message = "errors.reservation.dateNotFuture")
    private LocalDateTime fromHour;

    @NotNull(message = "errors.reservation.guestsRequired")
    private Integer peopleNr;

    @NotEmpty(message = "errors.table.required")
    private List<@NotNull(message = "errors.table.required") Long> tableIds;
}
