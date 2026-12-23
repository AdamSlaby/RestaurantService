package pl.restaurant.security.chain;

import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.restaurant.security.AuthorizationRules;
import pl.restaurant.security.Role;

import java.util.List;
import java.util.Map;

@SpringBootApplication
class ChainTestApplication {
    private static final PathPatternRequestMatcher.Builder paths = PathPatternRequestMatcher.withDefaults();

    @Bean
    AuthorizationRules authorizationRules() {
        return requests -> requests
                .requestMatchers(paths.matcher("/open")).permitAll()
                .requestMatchers(paths.matcher("/admin")).hasAnyRole(Role.ADMIN.toString());
    }

    @Bean
    JwtDecoder jwtDecoder() {
        return token -> switch (token) {
            case "own-admin" -> jwt(token, "own-service", "admin");
            case "other-admin" -> jwt(token, "other-service", "admin");
            default -> throw new BadJwtException("unknown token");
        };
    }

    private static Jwt jwt(String token, String client, String role) {
        return Jwt.withTokenValue(token).header("alg", "none").claim("sub", "user")
                .claim("resource_access", Map.of(client, Map.of("roles", List.of(role)))).build();
    }

    @RestController
    static class Endpoints {
        @GetMapping({"/open", "/admin", "/unlisted"})
        String answer() {
            return "ok";
        }
    }
}
