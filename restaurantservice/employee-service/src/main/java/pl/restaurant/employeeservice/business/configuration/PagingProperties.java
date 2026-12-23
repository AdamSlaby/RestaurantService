package pl.restaurant.employeeservice.business.configuration;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.employeeservice.business.service.PagingPolicy;

@Validated
@ConfigurationProperties(prefix = "app.paging")
public record PagingProperties(@Positive @Max(100) int pageSize) implements PagingPolicy {
}
