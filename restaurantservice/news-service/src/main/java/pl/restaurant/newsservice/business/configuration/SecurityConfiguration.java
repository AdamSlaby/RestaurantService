package pl.restaurant.newsservice.business.configuration;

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
                .requestMatchers(paths.matcher("/info/{id}")).permitAll()
                .requestMatchers(paths.matcher("/list/info")).permitAll()
                .requestMatchers(paths.matcher("/details/{id}")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/list")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher("/")).hasAnyRole(Role.ADMIN.toString())
                .requestMatchers(paths.matcher(HttpMethod.PATCH, "/{id}"), paths.matcher(HttpMethod.DELETE, "/{id}")).hasAnyRole(Role.ADMIN.toString());
    }
}
