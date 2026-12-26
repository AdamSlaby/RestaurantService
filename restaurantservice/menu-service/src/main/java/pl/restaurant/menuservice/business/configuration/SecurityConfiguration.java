package pl.restaurant.menuservice.business.configuration;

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
                .requestMatchers(paths.matcher(HttpMethod.GET, "/type/")).permitAll()
                .requestMatchers(paths.matcher("/type/")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/type/{id}")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/type/{id}/image")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/unit/")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/dishes")).permitAll()
                .requestMatchers(paths.matcher("/dishes/list")).permitAll()
                .requestMatchers(paths.matcher("/all")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher(HttpMethod.DELETE, "/{id}")).hasAnyRole(Role.ADMIN.toString());
    }
}
