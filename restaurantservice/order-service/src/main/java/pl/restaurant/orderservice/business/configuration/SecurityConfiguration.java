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
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import pl.restaurant.orderservice.business.exception.RestAccessDeniedHandler;
import pl.restaurant.orderservice.business.exception.RestAuthenticationEntryPoint;

@Profile("!test")
@Configuration
@EnableWebSecurity
public class SecurityConfiguration {
    private static final PathPatternRequestMatcher.Builder paths = PathPatternRequestMatcher.withDefaults();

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
                        .requestMatchers(paths.matcher("/v3/api-docs/**"), paths.matcher("/v3/api-docs.yaml"), paths.matcher("/configuration/ui"), paths.matcher("/swagger-resources/**"),
                                paths.matcher("/configuration/security"), paths.matcher("/swagger-ui.html"), paths.matcher("/webjars/**")).permitAll()
                        .requestMatchers(paths.matcher("/error")).permitAll()
                        .requestMatchers(paths.matcher("/list")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/info/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/active")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/best")).permitAll()
                        .requestMatchers(paths.matcher("/restaurant")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/reserve")).permitAll()
                        .requestMatchers(paths.matcher("/restaurant/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/restaurant/update/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/online/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/pay/paypal/{id}")).permitAll()
                        .requestMatchers(paths.matcher("/pay/cancel")).permitAll()
                        .requestMatchers(paths.matcher("/pay/success")).permitAll()
                        .requestMatchers(paths.matcher("/statistic/income")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/statistic/orders")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/statistic/meals")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/statistic/active")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/statistic/hours")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/statistic/")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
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
                paths.matcher(HttpMethod.GET, "/pay/payu/{id}"),
                paths.matcher(HttpMethod.POST, "/pay/payu/notify"));
    }
}
