package pl.restaurant.orderservice.business.configuration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer;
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
                .requestMatchers(paths.matcher("/list")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/info/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/active")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/best")).permitAll()
                .requestMatchers(paths.matcher("/restaurant")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/reserve")).permitAll()
                .requestMatchers(paths.matcher("/restaurant/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/restaurant/update/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/online/{id}")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher(HttpMethod.POST, "/pay/paypal/{id}")).permitAll()
                .requestMatchers(paths.matcher(HttpMethod.POST, "/pay/payu/{id}")).permitAll()
                .requestMatchers(paths.matcher("/pay/cancel")).permitAll()
                .requestMatchers(paths.matcher("/pay/success")).permitAll()
                .requestMatchers(paths.matcher("/statistic/income")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/statistic/orders")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/statistic/meals")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/statistic/active")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/statistic/hours")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString(), Role.WAITER.toString())
                .requestMatchers(paths.matcher("/statistic/")).hasAnyRole(Role.MANAGER.toString(), Role.ADMIN.toString());
    }

    @Bean
    public WebSecurityCustomizer ignorePayuNotifications() {
        return web -> web.ignoring().requestMatchers(paths.matcher(HttpMethod.POST, "/pay/payu/notify"));
    }
}
