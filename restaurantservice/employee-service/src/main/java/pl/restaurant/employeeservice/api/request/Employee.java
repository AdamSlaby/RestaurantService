package pl.restaurant.employeeservice.api.request;

import lombok.*;
import pl.restaurant.logging.Sensitive;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Employee {
    @NotNull(message = "errors.restaurant.required")
    @Min(value = 0, message = "errors.restaurant.invalid")
    private Long restaurantId;

    @NotBlank(message = "errors.name.required")
    @Pattern(regexp = "^(?=.{2,33}$)[\\p{L}\\p{M}]+([ '’-][\\p{L}\\p{M}]+)*$", message = "errors.name.invalid")
    private String name;

    @NotBlank(message = "errors.surname.required")
    @Pattern(regexp = "^(?=.{2,33}$)[\\p{L}\\p{M}]+([ '’-][\\p{L}\\p{M}]+)*$",
            message = "errors.surname.invalid")
    private String surname;

    @NotNull(message = "errors.workstation.required")
    @Min(value = 0, message = "errors.workstation.invalid")
    private Integer workstationId;

    @Sensitive
    @NotBlank(message = "errors.phone.required")
    @Pattern(regexp = "^(?<!\\w)(\\(?(\\+|00)?48\\)?)?[ -]?\\d{3}[ -]?\\d{3}[ -]?\\d{3}(?!\\w)$",
            message = "errors.phone.invalid")
    private String phoneNr;

    @NotBlank(message = "errors.employee.peselRequired")
    @Pattern(regexp = "^\\d{11}$", message = "errors.employee.peselInvalid")
    private String pesel;

    @NotBlank(message = "errors.employee.accountNrRequired")
    @Pattern(regexp = "^\\d{2}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}|\\d{26}$",
            message = "errors.employee.accountNrInvalid")
    private String accountNr;

    @NotNull(message = "errors.employee.salaryRequired")
    @Digits(integer = 5, fraction = 2, message = "errors.employee.salaryInvalid")
    private BigDecimal salary;

    @NotNull(message = "errors.employee.statusRequired")
    private Boolean active;

    @NotNull(message = "errors.employee.hiredRequired")
    private LocalDate employmentDate;

    private LocalDate dismissalDate;

    @Sensitive
    @Valid
    private Address address;
}
