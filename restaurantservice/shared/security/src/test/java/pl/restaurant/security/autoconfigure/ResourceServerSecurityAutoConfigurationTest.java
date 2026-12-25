package pl.restaurant.security.autoconfigure;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.security.oauth2.server.resource.autoconfigure.OAuth2ResourceServerAutoConfiguration;
import org.springframework.boot.security.oauth2.server.resource.autoconfigure.web.OAuth2ResourceServerWebSecurityAutoConfiguration;
import org.springframework.boot.test.context.runner.WebApplicationContextRunner;
import org.springframework.boot.validation.autoconfigure.ValidationAutoConfiguration;
import org.springframework.boot.webmvc.autoconfigure.WebMvcAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import pl.restaurant.security.AuthorizationRules;
import pl.restaurant.security.OwnRestaurant;
import pl.restaurant.security.ResourceServerPolicy;
import pl.restaurant.security.RestAccessDeniedHandler;
import pl.restaurant.security.RestAuthenticationEntryPoint;
import pl.restaurant.security.RestaurantAccess;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class ResourceServerSecurityAutoConfigurationTest {
    private final WebApplicationContextRunner runner = new WebApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(ValidationAutoConfiguration.class, WebMvcAutoConfiguration.class,
                    ResourceServerSecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class,
                    OAuth2ResourceServerAutoConfiguration.class, OAuth2ResourceServerWebSecurityAutoConfiguration.class));

    @Test
    void buildsTheChainFromTheServicesRulesAndItsClientId() {
        runner.withPropertyValues("app.keycloak.client-id=news-service").withUserConfiguration(ServiceRules.class).run(context -> {
            assertThat(context).hasNotFailed();
            assertThat(context.getBean(ResourceServerPolicy.class).clientId()).isEqualTo("news-service");
            assertThat(context).hasSingleBean(SecurityFilterChain.class);
            assertThat(context).hasSingleBean(RestAuthenticationEntryPoint.class);
            assertThat(context).hasSingleBean(RestAccessDeniedHandler.class);
        });
    }

    @Test
    void restaurantAccessIsThereOnlyForAServiceThatKnowsTheCallersRestaurant() {
        runner.withPropertyValues("app.keycloak.client-id=news-service").withUserConfiguration(ServiceRules.class)
                .run(context -> assertThat(context).doesNotHaveBean(RestaurantAccess.class));
        runner.withPropertyValues("app.keycloak.client-id=news-service").withUserConfiguration(ServiceRules.class)
                .withBean(OwnRestaurant.class, () -> caller -> 1L)
                .run(context -> assertThat(context).hasSingleBean(RestaurantAccess.class));
    }

    @Test
    void missingClientIdStopsTheStart() {
        runner.withUserConfiguration(ServiceRules.class).run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("clientId");
        });
    }

    @Test
    void missingRulesStopTheStart() {
        runner.withPropertyValues("app.keycloak.client-id=news-service").withUserConfiguration(Decoder.class).run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining(AuthorizationRules.class.getName());
        });
    }

    @Test
    void stepsAsideForAChainOfTheService() {
        runner.withPropertyValues("app.keycloak.client-id=news-service").withUserConfiguration(OwnChain.class).run(context -> {
            assertThat(context).hasNotFailed();
            assertThat(context.getBeansOfType(SecurityFilterChain.class)).containsOnlyKeys("ownChain");
        });
    }

    @Configuration(proxyBeanMethods = false)
    static class Decoder {
        @Bean
        JwtDecoder jwtDecoder() {
            return mock(JwtDecoder.class);
        }
    }

    @Configuration(proxyBeanMethods = false)
    static class ServiceRules extends Decoder {
        @Bean
        AuthorizationRules authorizationRules() {
            return requests -> requests.requestMatchers("/open").permitAll();
        }
    }

    @Configuration(proxyBeanMethods = false)
    static class OwnChain extends Decoder {
        @Bean
        SecurityFilterChain ownChain(HttpSecurity http) throws Exception {
            return http.authorizeHttpRequests(requests -> requests.anyRequest().permitAll()).build();
        }
    }
}
