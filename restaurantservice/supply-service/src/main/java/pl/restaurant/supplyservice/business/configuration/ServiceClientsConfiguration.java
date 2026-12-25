package pl.restaurant.supplyservice.business.configuration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatusCode;
import org.springframework.web.client.support.RestClientHttpServiceGroupConfigurer;
import org.springframework.web.service.registry.ImportHttpServices;
import pl.restaurant.security.OwnRestaurant;
import pl.restaurant.supplyservice.business.exception.RestaurantNotFoundException;
import pl.restaurant.supplyservice.business.service.EmployeeServiceClient;
import pl.restaurant.supplyservice.business.service.MenuServiceClient;
import pl.restaurant.supplyservice.business.service.RestaurantServiceClient;

@Configuration
@ImportHttpServices(group = "EMPLOYEE-SERVICE", types = EmployeeServiceClient.class)
@ImportHttpServices(group = "MENU-SERVICE", types = MenuServiceClient.class)
@ImportHttpServices(group = "RESTAURANT-SERVICE", types = RestaurantServiceClient.class)
public class ServiceClientsConfiguration {

    @Bean
    public OwnRestaurant ownRestaurant(EmployeeServiceClient employees) {
        return caller -> employees.getOwnRestaurantId("Bearer " + caller.getTokenValue());
    }

    @Bean
    public RestClientHttpServiceGroupConfigurer refusalsOfOtherServices() {
        return groups -> groups.forEachClient((group, client) ->
                client.defaultStatusHandler(HttpStatusCode::is4xxClientError, (request, response) -> {
                    throw new RestaurantNotFoundException();
                }));
    }
}
