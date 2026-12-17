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
    void bindsTheSenderAddress() {
        runner.withPropertyValues("app.mail.from=Restaurant <noreply@example.com>")
                .run(context -> assertThat(context.getBean(SenderPolicy.class).from())
                        .isEqualTo("Restaurant <noreply@example.com>"));
    }

    @Test
    void missingSenderStopsTheStart() {
        runner.run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("from");
        });
    }

    @EnableConfigurationProperties(SenderProperties.class)
    static class Config {
    }
}
