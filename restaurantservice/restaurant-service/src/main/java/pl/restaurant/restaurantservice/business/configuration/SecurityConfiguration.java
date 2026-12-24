package pl.restaurant.restaurantservice.business.configuration;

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
                .requestMatchers(paths.matcher("/info/{id}")).permitAll()
                .requestMatchers(paths.matcher("/exist/{id}")).permitAll()
                .requestMatchers(paths.matcher("/delivery-terms/{id}")).permitAll()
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
                .requestMatchers(paths.matcher("/reservation/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString());
    }
}
