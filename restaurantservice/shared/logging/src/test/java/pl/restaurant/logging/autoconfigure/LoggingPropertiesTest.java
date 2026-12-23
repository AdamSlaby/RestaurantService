package pl.restaurant.logging.autoconfigure;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.StandardEnvironment;
import pl.restaurant.logging.PayloadLoggingPolicy;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class LoggingPropertiesTest {
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(LoggingAutoConfiguration.class));

    @Test
    void theModuleBringsTheGlobalListAndAServiceCanAddFieldsAndOverrideTheLimit() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.getPropertySources().addFirst(new MapPropertySource("service", Map.of(
                "app.logging.payload-max-length", "100",
                "app.logging.additional-masked-fields[0]", "loyaltyCard")));

        new LoggingDefaultsEnvironmentPostProcessor().postProcessEnvironment(environment, new SpringApplication());
        LoggingProperties properties = Binder.get(environment).bind("app.logging", LoggingProperties.class).get();

        assertThat(properties.fieldsToMask()).contains("pesel", "accountNr", "buyerNip", "salary", "username",
                "password", "access_token", "client_secret", "loyaltyCard");
        assertThat(properties.fieldsToMask()).doesNotContain("name", "surname", "email");
        assertThat(properties.payloadMaxLength()).isEqualTo(100);
        assertThat(properties.responsePayloads()).isFalse();
        assertThat(properties.skippedClientPaths()).containsExactly("/eureka/**");
    }

    @Test
    void theContextUsesThePropertiesAsThePolicy() {
        runner.withPropertyValues("app.logging.masked-fields=pesel", "app.logging.payload-max-length=50")
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    assertThat(context.getBean(PayloadLoggingPolicy.class).fieldsToMask()).containsExactly("pesel");
                });
    }

    @Test
    void theContextDoesNotStartWithoutFieldsToMask() {
        runner.withPropertyValues("app.logging.payload-max-length=50")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("maskedFields"));
    }

    @Test
    void theContextDoesNotStartWithoutAPositivePayloadLimit() {
        runner.withPropertyValues("app.logging.masked-fields=pesel", "app.logging.payload-max-length=0")
                .run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining("payloadMaxLength"));
    }
}
