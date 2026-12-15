package pl.restaurant.employeeservice.business.configuration;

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
import pl.restaurant.employeeservice.business.exception.RestAccessDeniedHandler;
import pl.restaurant.employeeservice.business.exception.RestAuthenticationEntryPoint;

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
                        .requestMatchers(antMatcher("/login")).permitAll()
                        .requestMatchers(antMatcher("/list")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(antMatcher("/info/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(antMatcher("/schedule/new")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(antMatcher("/logout")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(antMatcher("/")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(antMatcher("/schedule")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(antMatcher(HttpMethod.PUT, "/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(antMatcher("/dismiss/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(antMatcher("/schedule/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(antMatcher("/name/{id}")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(antMatcher("/exist/{id}")).permitAll()
                        .requestMatchers(antMatcher("/workstation")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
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
