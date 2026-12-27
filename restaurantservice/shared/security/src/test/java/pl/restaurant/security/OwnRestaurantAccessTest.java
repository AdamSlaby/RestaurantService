package pl.restaurant.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class OwnRestaurantAccessTest {
    private final OwnRestaurant ownRestaurant = mock(OwnRestaurant.class);
    private final OwnRestaurantAccess access = new OwnRestaurantAccess(ownRestaurant);

    @AfterEach
    void logOut() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void aManagerSeesTheirOwnRestaurant() {
        logIn("manager");
        when(ownRestaurant.of(any())).thenReturn(3L);

        assertThatCode(() -> access.check(3L)).doesNotThrowAnyException();
    }

    @Test
    void aManagerIsRefusedAnotherRestaurantAndAllOfThem() {
        logIn("manager");
        when(ownRestaurant.of(any())).thenReturn(3L);

        assertThatThrownBy(() -> access.check(4L)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> access.check(null)).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void anEmployeeWithoutARestaurantIsRefused() {
        logIn("waiter");
        when(ownRestaurant.of(any())).thenReturn(null);

        assertThatThrownBy(() -> access.check(3L)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> access.check(null)).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void anAdminSeesEveryRestaurant() {
        logIn("admin");

        assertThatCode(() -> access.check(4L)).doesNotThrowAnyException();
        assertThatCode(() -> access.check(null)).doesNotThrowAnyException();
    }

    @Test
    void aCallerWithoutATokenIsRefused() {
        assertThatThrownBy(() -> access.check(3L)).isInstanceOf(AccessDeniedException.class);
    }

    private static void logIn(String role) {
        Jwt jwt = Jwt.withTokenValue("token").header("alg", "none").subject("user").build();
        SecurityContextHolder.getContext().setAuthentication(
                new JwtAuthenticationToken(jwt, AuthorityUtils.createAuthorityList("ROLE_" + role)));
    }
}
