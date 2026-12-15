package pl.restaurant.restaurantservice.business.configuration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import pl.restaurant.restaurantservice.business.exception.RestAccessDeniedHandler;
import pl.restaurant.restaurantservice.business.exception.RestAuthenticationEntryPoint;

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
                        .requestMatchers(paths.matcher("/info/{id}")).permitAll()
                        .requestMatchers(paths.matcher("/exist/{id}")).permitAll()
                        .requestMatchers(paths.matcher("/fee/{id}")).permitAll()
                        .requestMatchers(paths.matcher("/exist/table/{id}")).permitAll()
                        .requestMatchers(paths.matcher("/table")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/tables/{id}")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/details/{id}")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/short/{id}")).permitAll()
                        .requestMatchers(paths.matcher("/")).permitAll()
                        .requestMatchers(paths.matcher("/new")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher(HttpMethod.PUT, "/{id}")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/reservation/info/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/reservation/list")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/reservation/hours")).permitAll()
                        .requestMatchers(paths.matcher("/reservation/")).permitAll()
                        .requestMatchers(paths.matcher("/reservation/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .anyRequest().denyAll())
                .oauth2ResourceServer(resourceServer -> resourceServer
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter))
                        .authenticationEntryPoint(authenticationEntryPoint))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler));
        return http.build();
    }
}
