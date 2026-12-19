package pl.restaurant.time.autoconfigure;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.validation.autoconfigure.ValidationConfigurationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import pl.restaurant.time.BusinessTime;
import pl.restaurant.time.ClockBusinessTime;
import pl.restaurant.time.JvmTimeZoneCheck;
import pl.restaurant.time.TimeZonePolicy;
import pl.restaurant.time.validation.BusinessClockProvider;

import java.time.Clock;
import java.time.ZoneId;
import java.time.ZoneOffset;

@AutoConfiguration
@EnableConfigurationProperties(TimeProperties.class)
public class TimeAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public Clock clock() {
        return Clock.tickMillis(ZoneOffset.UTC);
    }

    @Bean
    @ConditionalOnMissingBean
    public BusinessTime businessTime(Clock clock, TimeZonePolicy policy) {
        return new ClockBusinessTime(clock, policy);
    }

    @Bean
    public JvmTimeZoneCheck jvmTimeZoneCheck() {
        JvmTimeZoneCheck check = new JvmTimeZoneCheck(ZoneId.systemDefault());
        check.warnUnlessUtc();
        return check;
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnClass(ValidationConfigurationCustomizer.class)
    static class ValidationClockConfiguration {

        @Bean
        ValidationConfigurationCustomizer businessClockValidation(Clock clock, TimeZonePolicy policy) {
            BusinessClockProvider clockProvider = new BusinessClockProvider(clock, policy);
            return configuration -> configuration.clockProvider(clockProvider);
        }
    }
}
