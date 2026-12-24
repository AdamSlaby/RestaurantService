package pl.restaurant.orderservice.business.service.statistic;

import lombok.AllArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import pl.restaurant.orderservice.business.service.client.EmployeeServiceClient;
import pl.restaurant.security.Role;

@Component
@AllArgsConstructor
public class OwnRestaurantAccess implements RestaurantAccess {
    private static final String ADMIN = "ROLE_" + Role.ADMIN;
    private EmployeeServiceClient employeeClient;

    @Override
    public void check(Long restaurantId) {
        Authentication caller = SecurityContextHolder.getContext().getAuthentication();
        if (!isAdmin(caller) && (restaurantId == null || !restaurantId.equals(ownRestaurantId(caller)))) {
            throw new AccessDeniedException("Statistics of another restaurant");
        }
    }

    private static boolean isAdmin(Authentication caller) {
        return caller != null && caller.getAuthorities().stream()
                .anyMatch(authority -> ADMIN.equals(authority.getAuthority()));
    }

    private Long ownRestaurantId(Authentication caller) {
        return caller instanceof JwtAuthenticationToken token
                ? employeeClient.getOwnRestaurantId("Bearer " + token.getToken().getTokenValue())
                : null;
    }
}
