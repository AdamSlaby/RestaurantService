package pl.restaurant.employeeservice.business.configuration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import pl.restaurant.security.AuthorizationRules;
import pl.restaurant.security.Role;

@Profile("!test")
@Configuration
public class SecurityConfiguration {
    private static final PathPatternRequestMatcher.Builder paths = PathPatternRequestMatcher.withDefaults();

    @Bean
    public AuthorizationRules authorizationRules() {
        return requests -> requests
                .requestMatchers(paths.matcher("/login")).permitAll()
                .requestMatchers(paths.matcher("/list")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/info/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/schedule/new")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/logout")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/schedule")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                .requestMatchers(paths.matcher(HttpMethod.PUT, "/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/dismiss/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/schedule/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/name/{id}")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/own/restaurant")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/own/profile")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/exist/{id}")).permitAll()
                .requestMatchers(paths.matcher("/workstation")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString());
    }
}
