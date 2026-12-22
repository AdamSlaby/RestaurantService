package pl.restaurant.mailservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import pl.restaurant.mailservice.business.configuration.SenderProperties;
import pl.restaurant.mailservice.business.service.SenderPolicy;

import static org.assertj.core.api.Assertions.assertThat;

class SenderPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class))
            .withUserConfiguration(Config.class);

    @Test
    void bindsTheSenderAndTheRestaurantAddress() {
        runner.withPropertyValues("app.mail.from=Restaurant <noreply@example.com>", "app.mail.restaurant-address=kontakt@example.com")
                .run(context -> {
                    assertThat(context.getBean(SenderPolicy.class).from()).isEqualTo("Restaurant <noreply@example.com>");
                    assertThat(context.getBean(SenderPolicy.class).restaurantAddress()).isEqualTo("kontakt@example.com");
                });
    }

    @Test
    void missingSenderStopsTheStart() {
        runner.withPropertyValues("app.mail.restaurant-address=kontakt@example.com").run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("from");
        });
    }

    @Test
    void missingRestaurantAddressStopsTheStart() {
        runner.withPropertyValues("app.mail.from=Restaurant <noreply@example.com>").run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("restaurantAddress");
        });
    }

    @EnableConfigurationProperties(SenderProperties.class)
    static class Config {
    }
}
