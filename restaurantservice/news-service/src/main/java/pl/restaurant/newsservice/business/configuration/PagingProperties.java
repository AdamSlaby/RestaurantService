package pl.restaurant.newsservice.business.configuration;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import pl.restaurant.newsservice.business.service.PagingPolicy;

@Validated
@ConfigurationProperties(prefix = "app.paging")
public record PagingProperties(@Positive @Max(100) int customerPageSize, @Positive @Max(100) int staffPageSize)
        implements PagingPolicy {
}
