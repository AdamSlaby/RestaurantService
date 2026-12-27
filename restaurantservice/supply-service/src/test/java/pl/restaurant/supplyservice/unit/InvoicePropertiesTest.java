package pl.restaurant.supplyservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import pl.restaurant.supplyservice.business.configuration.InvoiceProperties;
import pl.restaurant.supplyservice.business.service.InvoicePolicy;

import static org.assertj.core.api.Assertions.assertThat;

class InvoicePropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheTaxTolerance() {
        runner.withPropertyValues("app.invoice.tax-tolerance=0.05").run(context ->
                assertThat(context.getBean(InvoicePolicy.class).taxTolerance()).isEqualByComparingTo("0.05"));
    }

    @Test
    void aMissingOrNegativeToleranceStopsTheStart() {
        runner.run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("taxTolerance"));
        runner.withPropertyValues("app.invoice.tax-tolerance=-0.01")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("taxTolerance"));
    }

    @EnableConfigurationProperties(InvoiceProperties.class)
    static class Config {
    }
}
