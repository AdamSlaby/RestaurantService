package pl.restaurant.supplyservice.business.configuration;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.supplyservice.business.service.InvoicePolicy;

import java.math.BigDecimal;

@Validated
@ConfigurationProperties(prefix = "app.invoice")
public record InvoiceProperties(@NotNull @PositiveOrZero @DecimalMax("1") BigDecimal taxTolerance)
        implements InvoicePolicy {
}
