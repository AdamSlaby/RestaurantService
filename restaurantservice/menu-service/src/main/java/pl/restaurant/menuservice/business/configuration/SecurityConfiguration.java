package pl.restaurant.menuservice.business.configuration;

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
import pl.restaurant.menuservice.business.exception.RestAccessDeniedHandler;
import pl.restaurant.menuservice.business.exception.RestAuthenticationEntryPoint;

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
                        .requestMatchers(paths.matcher("/image/**")).permitAll()
                        .requestMatchers(paths.matcher("/ingredient/")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/ingredient/map")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/ingredient/name")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/ingredient/exists")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/meal/info/{id}")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/meal/list")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/meal/all")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                        .requestMatchers(paths.matcher("/meal/best")).permitAll()
                        .requestMatchers(paths.matcher("/meal/valid/{id}")).permitAll()
                        .requestMatchers(paths.matcher("/meal/meals/{id}")).hasAnyRole(Role.COMPUTER.toString())
                        .requestMatchers(paths.matcher("/meal/")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/meal/{id}")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/meal/rollback/{id}")).hasAnyRole(Role.COMPUTER.toString())
                        .requestMatchers(paths.matcher("/type/")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/type/{id}")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/unit/")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/dishes")).permitAll()
                        .requestMatchers(paths.matcher("/dishes/list")).permitAll()
                        .requestMatchers(paths.matcher("/all")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher("/")).hasAnyRole(Role.ADMIN.toString())
                        .requestMatchers(paths.matcher(HttpMethod.DELETE, "/{id}")).hasAnyRole(Role.ADMIN.toString())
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
