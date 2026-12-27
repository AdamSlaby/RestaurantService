package pl.restaurant.supplyservice.api.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class Invoice {
    @NotEmpty(message = "errors.invoice.nrRequired")
    @Size(max = 20, message = "errors.invoice.nrTooLong")
    private String nr;

    @NotNull(message = "errors.restaurant.required")
    @Min(value = 0, message = "errors.restaurant.invalid")
    private Long restaurantId;

    @NotNull(message = "errors.invoice.dateRequired")
    private LocalDate date;

    @NotEmpty(message = "errors.invoice.sellerNameRequired")
    @Size(max = 66, message = "errors.invoice.sellerNameTooLong")
    private String sellerName;

    @NotEmpty(message = "errors.invoice.buyerNameRequired")
    @Size(max = 66, message = "errors.invoice.buyerNameTooLong")
    private String buyerName;

    @Valid
    private Address sellerAddress;

    @Valid
    private Address buyerAddress;

    @NotEmpty(message = "errors.invoice.sellerNipRequired")
    @Pattern(regexp = "^\\d{10}$", message = "errors.invoice.nipInvalid")
    private String sellerNip;

    @NotEmpty(message = "errors.invoice.buyerNipRequired")
    @Pattern(regexp = "^\\d{10}$", message = "errors.invoice.nipInvalid")
    private String buyerNip;

    @NotNull(message = "errors.invoice.completionDateRequired")
    private LocalDate completionDate;

    @NotNull(message = "errors.invoice.priceRequired")
    @Min(value = 0, message = "errors.invoice.priceNegative")
    @Digits(integer = 5, fraction = 2, message = "errors.invoice.priceInvalid")
    private BigDecimal price;

    private List<@Valid Good> goods;
}
