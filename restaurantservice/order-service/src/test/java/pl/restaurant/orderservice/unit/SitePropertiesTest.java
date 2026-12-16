package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.validation.ValidationAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import pl.restaurant.orderservice.business.configuration.SiteProperties;
import pl.restaurant.orderservice.business.service.SitePolicy;

import static org.assertj.core.api.Assertions.assertThat;

class SitePropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheConfiguredValues() {
        runner.withPropertyValues("app.site.order-service-url=https://shop.example.test/order",
                        "app.site.frontend-url=https://shop.example.test")
                .run(context -> {
                    SitePolicy site = context.getBean(SitePolicy.class);
                    assertThat(site.orderServiceUrl()).isEqualTo("https://shop.example.test/order");
                    assertThat(site.frontendUrl()).isEqualTo("https://shop.example.test");
                });
    }

    @Test
    void missingValueStopsTheStart() {
        runner.withPropertyValues("app.site.order-service-url=https://shop.example.test/order")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("frontendUrl");
                });
    }

    @EnableConfigurationProperties(SiteProperties.class)
    static class Config {
    }
}
