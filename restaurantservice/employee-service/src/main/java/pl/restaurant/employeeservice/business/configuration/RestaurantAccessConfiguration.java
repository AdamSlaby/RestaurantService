package pl.restaurant.employeeservice.business.configuration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.oidc.StandardClaimNames;
import pl.restaurant.employeeservice.business.utility.CredentialsGenerator;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.security.OwnRestaurant;

@Configuration
public class RestaurantAccessConfiguration {

    @Bean
    public OwnRestaurant ownRestaurant(EmployeeRepo employeeRepo) {
        return caller -> employeeRepo.getEmployeeRestaurantId(CredentialsGenerator
                .employeeId(caller.getClaimAsString(StandardClaimNames.PREFERRED_USERNAME))).orElse(null);
    }
}
