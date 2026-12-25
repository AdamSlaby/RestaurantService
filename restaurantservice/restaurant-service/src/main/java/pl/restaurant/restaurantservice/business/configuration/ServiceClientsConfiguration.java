package pl.restaurant.restaurantservice.business.configuration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.service.registry.ImportHttpServices;
import pl.restaurant.restaurantservice.business.service.client.EmployeeServiceClient;
import pl.restaurant.security.OwnRestaurant;

@Configuration
@ImportHttpServices(group = "EMPLOYEE-SERVICE", types = EmployeeServiceClient.class)
public class ServiceClientsConfiguration {

    @Bean
    public OwnRestaurant ownRestaurant(EmployeeServiceClient employees) {
        return caller -> employees.getOwnRestaurantId("Bearer " + caller.getTokenValue());
    }
}
