package pl.restaurant.restaurantservice.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import pl.restaurant.restaurantservice.business.configuration.KeycloakClientRolesConverter;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class KeycloakClientRolesConverterTest {
    private final KeycloakClientRolesConverter converter = new KeycloakClientRolesConverter("restaurant-service");

    @Test
    void mapsTheRolesOfItsOwnClient() {
        Jwt jwt = jwt(Map.of("resource_access", Map.of(
                "restaurant-service", Map.of("roles", List.of("admin", "manager")),
                "news-service", Map.of("roles", List.of("waiter")))));
        assertThat(converter.convert(jwt)).extracting(GrantedAuthority::getAuthority)
                .containsExactlyInAnyOrder("ROLE_admin", "ROLE_manager");
    }

    @Test
    void ignoresRealmRoles() {
        Jwt jwt = jwt(Map.of("realm_access", Map.of("roles", List.of("admin"))));
        assertThat(converter.convert(jwt)).isEmpty();
    }

    @Test
    void grantsNothingWithoutRolesForItsClient() {
        Jwt jwt = jwt(Map.of("resource_access", Map.of("account", Map.of("roles", List.of("view-profile")))));
        assertThat(converter.convert(jwt)).isEmpty();
    }

    private static Jwt jwt(Map<String, Object> claims) {
        Jwt.Builder builder = Jwt.withTokenValue("token").header("alg", "none").claim("sub", "user");
        claims.forEach(builder::claim);
        return builder.build();
    }
}
