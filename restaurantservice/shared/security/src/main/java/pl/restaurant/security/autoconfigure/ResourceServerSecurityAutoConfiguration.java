package pl.restaurant.security.autoconfigure;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.security.oauth2.server.resource.autoconfigure.web.OAuth2ResourceServerWebSecurityAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import pl.restaurant.security.AuthorizationRules;
import pl.restaurant.security.KeycloakClientRolesConverter;
import pl.restaurant.security.OwnRestaurant;
import pl.restaurant.security.OwnRestaurantAccess;
import pl.restaurant.security.ResourceServerPolicy;
import pl.restaurant.security.RestAccessDeniedHandler;
import pl.restaurant.security.RestAuthenticationEntryPoint;
import pl.restaurant.security.RestaurantAccess;

@AutoConfiguration(before = {ServletWebSecurityAutoConfiguration.class, OAuth2ResourceServerWebSecurityAutoConfiguration.class})
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@EnableConfigurationProperties(ResourceServerProperties.class)
public class ResourceServerSecurityAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public RestAuthenticationEntryPoint restAuthenticationEntryPoint() {
        return new RestAuthenticationEntryPoint();
    }

    @Bean
    @ConditionalOnMissingBean
    public RestAccessDeniedHandler restAccessDeniedHandler() {
        return new RestAccessDeniedHandler();
    }

    @Bean
    @ConditionalOnBean(OwnRestaurant.class)
    @ConditionalOnMissingBean
    public RestaurantAccess restaurantAccess(OwnRestaurant ownRestaurant) {
        return new OwnRestaurantAccess(ownRestaurant);
    }

    @Configuration(proxyBeanMethods = false)
    @EnableWebSecurity
    @ConditionalOnMissingBean(SecurityFilterChain.class)
    static class ResourceServerFilterChainConfiguration {
        private static final PathPatternRequestMatcher.Builder paths = PathPatternRequestMatcher.withDefaults();

        @Bean
        SecurityFilterChain securityFilterChain(HttpSecurity http, AuthorizationRules rules, ResourceServerPolicy policy,
                                                RestAuthenticationEntryPoint authenticationEntryPoint,
                                                RestAccessDeniedHandler accessDeniedHandler) throws Exception {
            JwtAuthenticationConverter jwtConverter = new JwtAuthenticationConverter();
            jwtConverter.setJwtGrantedAuthoritiesConverter(new KeycloakClientRolesConverter(policy.clientId()));
            http
                    .cors(Customizer.withDefaults())
                    .csrf(csrf -> csrf.disable())
                    .formLogin(form -> form.disable())
                    .logout(logout -> logout.disable())
                    .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                    .authorizeHttpRequests(requests -> {
                        requests.requestMatchers(paths.matcher("/v3/api-docs/**"), paths.matcher("/v3/api-docs.yaml"), paths.matcher("/configuration/ui"), paths.matcher("/swagger-resources/**"),
                                paths.matcher("/configuration/security"), paths.matcher("/swagger-ui.html"), paths.matcher("/webjars/**")).permitAll();
                        requests.requestMatchers(paths.matcher("/error")).permitAll();
                        requests.requestMatchers(paths.matcher(HttpMethod.GET, "/actuator/**")).permitAll();
                        rules.authorize(requests);
                        requests.anyRequest().denyAll();
                    })
                    .oauth2ResourceServer(resourceServer -> resourceServer
                            .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter))
                            .authenticationEntryPoint(authenticationEntryPoint))
                    .exceptionHandling(exceptions -> exceptions
                            .authenticationEntryPoint(authenticationEntryPoint)
                            .accessDeniedHandler(accessDeniedHandler));
            return http.build();
        }
    }
}
