package pl.restaurant.orderservice.business.configuration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import pl.restaurant.orderservice.business.exception.RestAccessDeniedHandler;
import pl.restaurant.orderservice.business.exception.RestAuthenticationEntryPoint;

import static org.springframework.security.web.util.matcher.AntPathRequestMatcher.antMatcher;

@Profile("!test")
@Configuration
@EnableWebSecurity
public class SecurityConfiguration {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   RestAuthenticationEntryPoint authenticationEntryPoint,
                                                   RestAccessDeniedHandler accessDeniedHandler,
                                                   @Value("${app.keycloak.client-id}") String clientId) throws Exception {
        JwtAuthenticationConverter jwtConverter = new JwtAuthenticationConverter();
        jwtConverter.setJwtGrantedAuthoritiesConverter(new KeycloakClientRolesConverter(clientId));
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .formLogin(form -> form.disable())
                .logout(logout -> logout.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(antMatcher("/v3/api-docs/**"), antMatcher("/v3/api-docs.yaml"), antMatcher("/configuration/ui"), antMatcher("/swagger-resources/**"),
                                antMatcher("/configuration/security"), antMatcher("/swagger-ui.html"), antMatcher("/webjars/**")).permitAll()
                        .requestMatchers(antMatcher("/error")).permitAll()
                        .requestMatchers(antMatcher("/list")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/info/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/active")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/best")).permitAll()
                        .requestMatchers(antMatcher("/restaurant")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/reserve")).permitAll()
                        .requestMatchers(antMatcher("/restaurant/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/restaurant/update/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/online/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/pay/paypal/{id}")).permitAll()
                        .requestMatchers(antMatcher("/pay/cancel")).permitAll()
                        .requestMatchers(antMatcher("/pay/success")).permitAll()
                        .requestMatchers(antMatcher("/statistic/income")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/statistic/orders")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/statistic/meals")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/statistic/active")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/statistic/hours")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/statistic/")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .anyRequest().denyAll())
                .oauth2ResourceServer(resourceServer -> resourceServer
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter))
                        .authenticationEntryPoint(authenticationEntryPoint))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler));
        return http.build();
    }

    @Bean
    public WebSecurityCustomizer ignorePayuCallbacks() {
        return web -> web.ignoring().requestMatchers(
                antMatcher(HttpMethod.GET, "/pay/payu/{id}"),
                antMatcher(HttpMethod.POST, "/pay/payu/notify"));
    }
}
