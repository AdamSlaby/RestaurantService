package pl.restaurant.security.test;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.test.context.runner.WebApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import org.springframework.boot.webmvc.autoconfigure.WebMvcAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import pl.restaurant.security.AuthorizationRules;
import pl.restaurant.security.autoconfigure.ResourceServerSecurityAutoConfiguration;
import pl.restaurant.time.autoconfigure.TimeAutoConfiguration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class TestSecurityAutoConfigurationTest {
    private final WebApplicationContextRunner runner = new WebApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class, WebMvcAutoConfiguration.class, TimeAutoConfiguration.class,
                    TestSecurityAutoConfiguration.class, ResourceServerSecurityAutoConfiguration.class,
                    ServletWebSecurityAutoConfiguration.class))
            .withPropertyValues("app.time.zone=Europe/Warsaw", "app.keycloak.client-id=news-service")
            .withUserConfiguration(ServiceRules.class);

    @Test
    void theTestProfileReplacesTheResourceServerChain() {
        runner.withPropertyValues("spring.profiles.active=test").run(context -> {
            assertThat(context).hasNotFailed();
            assertThat(context.getBeansOfType(SecurityFilterChain.class)).containsOnlyKeys("testSecurityFilterChain");
        });
    }

    @Test
    void otherProfilesKeepTheResourceServerChain() {
        runner.withPropertyValues("spring.profiles.active=dev").run(context -> {
            assertThat(context).hasNotFailed();
            assertThat(context.getBeansOfType(SecurityFilterChain.class)).containsOnlyKeys("securityFilterChain");
        });
    }

    @Configuration(proxyBeanMethods = false)
    static class ServiceRules {
        @Bean
        AuthorizationRules authorizationRules() {
            return requests -> requests.requestMatchers("/open").permitAll();
        }

        @Bean
        JwtDecoder jwtDecoder() {
            return mock(JwtDecoder.class);
        }
    }
}
