package pl.restaurant.logging.autoconfigure;

import org.springframework.beans.factory.BeanFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.AutoConfigurationPackages;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.restclient.RestClientCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import pl.restaurant.logging.ClientLoggingPolicy;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.ThrowSite;
import pl.restaurant.logging.client.PayloadLoggingInterceptor;
import pl.restaurant.logging.client.PayloadLoggingRestClientCustomizer;
import pl.restaurant.logging.feign.PayloadFeignLogger;
import pl.restaurant.logging.http.PayloadCapturingAdvice;
import pl.restaurant.logging.http.RequestLoggingFilter;
import pl.restaurant.logging.http.UserIdInterceptor;
import pl.restaurant.logging.masking.PayloadMasker;
import pl.restaurant.logging.rabbit.LoggingContainerCustomizer;
import pl.restaurant.logging.rabbit.MessageConverterMaskingPostProcessor;

import java.util.List;

@AutoConfiguration
@EnableConfigurationProperties(LoggingProperties.class)
public class LoggingAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean
    PayloadMasker payloadMasker(PayloadLoggingPolicy policy) {
        return new PayloadMasker(policy);
    }

    @Bean
    @ConditionalOnMissingBean
    ThrowSite throwSite(BeanFactory beanFactory) {
        List<String> packages = AutoConfigurationPackages.has(beanFactory) ? AutoConfigurationPackages.get(beanFactory) : List.of();
        String own = ThrowSite.class.getPackageName();
        return new ThrowSite(packages, List.of(own + ".http", own + ".client", own + ".feign", own + ".rabbit"));
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
    @ConditionalOnClass(name = "org.springframework.web.servlet.DispatcherServlet")
    static class HttpServerLogging {
        @Bean
        @ConditionalOnMissingBean
        RequestLoggingFilter requestLoggingFilter(ThrowSite throwSite) {
            return new RequestLoggingFilter(throwSite);
        }

        @Bean
        @ConditionalOnMissingBean
        PayloadCapturingAdvice payloadCapturingAdvice(PayloadMasker masker, PayloadLoggingPolicy policy) {
            return new PayloadCapturingAdvice(masker, policy);
        }
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
    @ConditionalOnClass(name = {"org.springframework.web.servlet.DispatcherServlet",
            "org.springframework.security.core.context.SecurityContextHolder"})
    static class UserIdLogging {
        @Bean
        UserIdInterceptor userIdInterceptor() {
            return new UserIdInterceptor();
        }

        @Bean
        WebMvcConfigurer userIdInterceptorRegistration(UserIdInterceptor interceptor) {
            return new WebMvcConfigurer() {
                @Override
                public void addInterceptors(InterceptorRegistry registry) {
                    registry.addInterceptor(interceptor);
                }
            };
        }
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnClass(name = "org.springframework.boot.restclient.RestClientCustomizer")
    static class HttpClientLogging {
        @Bean
        @ConditionalOnMissingBean
        PayloadLoggingInterceptor payloadLoggingInterceptor(PayloadMasker masker, PayloadLoggingPolicy policy,
                ThrowSite throwSite, ClientLoggingPolicy clientPolicy) {
            return new PayloadLoggingInterceptor(masker, policy, throwSite, clientPolicy);
        }

        @Bean
        @Order(Ordered.LOWEST_PRECEDENCE)
        RestClientCustomizer payloadLoggingRestClientCustomizer(PayloadLoggingInterceptor interceptor, PayloadMasker masker) {
            return new PayloadLoggingRestClientCustomizer(interceptor, masker);
        }
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnClass(name = "feign.Logger")
    static class FeignLogging {
        @Bean
        @ConditionalOnMissingBean
        feign.Logger payloadFeignLogger(PayloadMasker masker, PayloadLoggingPolicy policy, ThrowSite throwSite) {
            return new PayloadFeignLogger(masker, policy, throwSite);
        }

        @Bean
        @ConditionalOnMissingBean
        feign.Logger.Level payloadFeignLoggerLevel() {
            return feign.Logger.Level.BASIC;
        }
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnClass(name = "org.springframework.amqp.rabbit.listener.SimpleMessageListenerContainer")
    static class RabbitLogging {
        @Bean
        @ConditionalOnMissingBean
        LoggingContainerCustomizer loggingContainerCustomizer(PayloadMasker masker, ThrowSite throwSite) {
            return new LoggingContainerCustomizer(masker, throwSite);
        }

        @Bean
        static MessageConverterMaskingPostProcessor messageConverterMaskingPostProcessor(ObjectProvider<PayloadMasker> masker) {
            return new MessageConverterMaskingPostProcessor(masker);
        }
    }
}
