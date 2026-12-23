package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.employeeservice.business.configuration.PagingProperties;
import pl.restaurant.employeeservice.business.service.PagingPolicy;

import static org.assertj.core.api.Assertions.assertThat;

class PagingPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsThePageSize() {
        runner.withPropertyValues("app.paging.page-size=10")
                .run(context -> assertThat(context.getBean(PagingPolicy.class).pageSize()).isEqualTo(10));
    }

    @Test
    void withoutAPageSizeTheServiceDoesNotStart() {
        runner.run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("pageSize"));
    }

    @EnableConfigurationProperties(PagingProperties.class)
    static class Config {
    }
}
