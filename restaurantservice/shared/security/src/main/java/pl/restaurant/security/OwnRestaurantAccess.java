package pl.restaurant.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

public class OwnRestaurantAccess implements RestaurantAccess {
    private final OwnRestaurant ownRestaurant;

    public OwnRestaurantAccess(OwnRestaurant ownRestaurant) {
        this.ownRestaurant = ownRestaurant;
    }

    @Override
    public void check(Long restaurantId) {
        Authentication caller = SecurityContextHolder.getContext().getAuthentication();
        if (!Role.ADMIN.isHeldBy(caller) && (restaurantId == null || !restaurantId.equals(ownRestaurantId(caller)))) {
            throw new AccessDeniedException("Data of another restaurant");
        }
    }

    private Long ownRestaurantId(Authentication caller) {
        return caller instanceof JwtAuthenticationToken token ? ownRestaurant.of(token.getToken()) : null;
    }
}
