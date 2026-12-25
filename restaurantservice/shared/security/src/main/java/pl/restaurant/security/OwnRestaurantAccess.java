package pl.restaurant.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

public class OwnRestaurantAccess implements RestaurantAccess {
    private static final String ADMIN = "ROLE_" + Role.ADMIN;
    private final OwnRestaurant ownRestaurant;

    public OwnRestaurantAccess(OwnRestaurant ownRestaurant) {
        this.ownRestaurant = ownRestaurant;
    }

    @Override
    public void check(Long restaurantId) {
        Authentication caller = SecurityContextHolder.getContext().getAuthentication();
        if (!isAdmin(caller) && (restaurantId == null || !restaurantId.equals(ownRestaurantId(caller)))) {
            throw new AccessDeniedException("Data of another restaurant");
        }
    }

    private static boolean isAdmin(Authentication caller) {
        return caller != null && caller.getAuthorities().stream()
                .anyMatch(authority -> ADMIN.equals(authority.getAuthority()));
    }

    private Long ownRestaurantId(Authentication caller) {
        return caller instanceof JwtAuthenticationToken token ? ownRestaurant.of(token.getToken()) : null;
    }
}
