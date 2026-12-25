package pl.restaurant.employeeservice.business.configuration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.oidc.StandardClaimNames;
import pl.restaurant.employeeservice.business.service.EmployeeService;
import pl.restaurant.security.OwnRestaurant;

@Configuration
public class RestaurantAccessConfiguration {

    @Bean
    public OwnRestaurant ownRestaurant(EmployeeService employeeService) {
        return caller -> employeeService.getOwnRestaurantId(caller.getClaimAsString(StandardClaimNames.PREFERRED_USERNAME));
    }
}
