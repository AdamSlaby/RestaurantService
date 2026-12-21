package pl.restaurant.logging.autoconfigure;

import org.junit.jupiter.api.Test;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.restclient.RestClientCustomizer;
import org.springframework.boot.test.context.FilteredClassLoader;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.test.context.runner.WebApplicationContextRunner;
import pl.restaurant.logging.ThrowSite;
import pl.restaurant.logging.client.PayloadLoggingInterceptor;
import pl.restaurant.logging.feign.PayloadFeignLogger;
import pl.restaurant.logging.http.PayloadCapturingAdvice;
import pl.restaurant.logging.http.RequestLoggingFilter;
import pl.restaurant.logging.masking.PayloadMasker;
import pl.restaurant.logging.rabbit.LoggingContainerCustomizer;
import pl.restaurant.logging.rabbit.MaskingMessageConverter;

import static org.assertj.core.api.Assertions.assertThat;

class LoggingAutoConfigurationTest {
    private static final String[] SETTINGS = {"app.logging.masked-fields=pesel", "app.logging.payload-max-length=50"};

    @Test
    void aServletServiceGetsEveryBoundaryWhoseLibraryItHas() {
        new WebApplicationContextRunner()
                .withConfiguration(AutoConfigurations.of(LoggingAutoConfiguration.class))
                .withPropertyValues(SETTINGS)
                .run(context -> {
                    assertThat(context).hasSingleBean(PayloadMasker.class);
                    assertThat(context).hasSingleBean(ThrowSite.class);
                    assertThat(context).hasSingleBean(RequestLoggingFilter.class);
                    assertThat(context).hasSingleBean(PayloadCapturingAdvice.class);
                    assertThat(context).hasSingleBean(PayloadLoggingInterceptor.class);
                    assertThat(context).hasSingleBean(RestClientCustomizer.class);
                    assertThat(context.getBean(feign.Logger.class)).isInstanceOf(PayloadFeignLogger.class);
                    assertThat(context.getBean(feign.Logger.Level.class)).isEqualTo(feign.Logger.Level.BASIC);
                    assertThat(context).hasSingleBean(LoggingContainerCustomizer.class);
                });
    }

    @Test
    void aServiceWithoutWebFeignOrRabbitGetsOnlyTheMaskerAndTheThrowSite() {
        new ApplicationContextRunner()
                .withConfiguration(AutoConfigurations.of(LoggingAutoConfiguration.class))
                .withClassLoader(new FilteredClassLoader("feign", "org.springframework.amqp"))
                .withPropertyValues(SETTINGS)
                .run(context -> {
                    assertThat(context).hasSingleBean(PayloadMasker.class);
                    assertThat(context).hasSingleBean(ThrowSite.class);
                    assertThat(context).doesNotHaveBean(RequestLoggingFilter.class);
                    assertThat(context).doesNotHaveBean("payloadFeignLogger");
                    assertThat(context).doesNotHaveBean(LoggingContainerCustomizer.class);
                });
    }

    @Test
    void aServicesMessageConverterIsWrappedSoConvertedMessagesAreMasked() {
        new ApplicationContextRunner()
                .withConfiguration(AutoConfigurations.of(LoggingAutoConfiguration.class))
                .withPropertyValues(SETTINGS)
                .withBean(MessageConverter.class, JacksonJsonMessageConverter::new)
                .run(context -> assertThat(context.getBean(MessageConverter.class)).isInstanceOf(MaskingMessageConverter.class));
    }

    @Test
    void aServiceOwnFeignLoggerWins() {
        feign.Logger own = new feign.Logger.NoOpLogger();
        new ApplicationContextRunner()
                .withConfiguration(AutoConfigurations.of(LoggingAutoConfiguration.class))
                .withPropertyValues(SETTINGS)
                .withBean(feign.Logger.class, () -> own)
                .run(context -> assertThat(context.getBean(feign.Logger.class)).isSameAs(own));
    }
}
