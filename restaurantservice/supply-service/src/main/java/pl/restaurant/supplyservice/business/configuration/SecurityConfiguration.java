package pl.restaurant.supplyservice.business.configuration;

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
                .requestMatchers(paths.matcher("/invoice/list")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
                .requestMatchers(paths.matcher("/invoice/tax-types")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
                .requestMatchers(paths.matcher("/invoice/")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
                .requestMatchers(paths.matcher("/list/{id}")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
                .requestMatchers(paths.matcher("/")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString())
                .requestMatchers(paths.matcher(HttpMethod.POST, "/{id}")).permitAll()
                .requestMatchers(paths.matcher("/rollback/{id}")).hasAnyRole(Role.COMPUTER.toString())
                .requestMatchers(paths.matcher("/update/{id}")).hasAnyRole(Role.COMPUTER.toString())
                .requestMatchers(paths.matcher("/unit/")).hasAnyRole(Role.ADMIN.toString(), Role.MANAGER.toString());
    }
}
