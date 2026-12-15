package pl.restaurant.supplyservice.business.configuration;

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
import pl.restaurant.supplyservice.business.exception.RestAccessDeniedHandler;
import pl.restaurant.supplyservice.business.exception.RestAuthenticationEntryPoint;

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
                        .requestMatchers(antMatcher("/invoice/list")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
                        .requestMatchers(antMatcher("/invoice/")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
                        .requestMatchers(antMatcher("/list/{id}")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
                        .requestMatchers(antMatcher("/")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
                        .requestMatchers(antMatcher(HttpMethod.POST, "/{id}")).permitAll()
                        .requestMatchers(antMatcher("/rollback/{id}")).hasAnyRole(Role.COMPUTER.toString())
                        .requestMatchers(antMatcher("/update/{id}")).hasAnyRole(Role.COMPUTER.toString())
                        .requestMatchers(antMatcher("/unit/")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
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
