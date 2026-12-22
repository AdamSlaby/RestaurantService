package pl.restaurant.newsservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.newsservice.business.configuration.PagingProperties;
import pl.restaurant.newsservice.business.service.PagingPolicy;

import static org.assertj.core.api.Assertions.assertThat;

class PagingPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsBothPageSizes() {
        runner.withPropertyValues("app.paging.customer-page-size=5", "app.paging.staff-page-size=10").run(context -> {
            assertThat(context.getBean(PagingPolicy.class).customerPageSize()).isEqualTo(5);
            assertThat(context.getBean(PagingPolicy.class).staffPageSize()).isEqualTo(10);
        });
    }

    @Test
    void withoutAPageSizeTheServiceDoesNotStart() {
        runner.withPropertyValues("app.paging.customer-page-size=5")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("staffPageSize"));
    }

    @Test
    void aPageOfMoreThanAHundredStopsTheStart() {
        runner.withPropertyValues("app.paging.customer-page-size=500", "app.paging.staff-page-size=10")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("customerPageSize"));
    }

    @EnableConfigurationProperties(PagingProperties.class)
    static class Config {
    }
}
