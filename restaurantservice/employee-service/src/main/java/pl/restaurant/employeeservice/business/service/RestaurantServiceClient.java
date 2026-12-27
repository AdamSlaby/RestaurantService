package pl.restaurant.employeeservice.business.service;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.service.annotation.GetExchange;
import pl.restaurant.employeeservice.api.response.RestaurantShortInfo;

public interface RestaurantServiceClient {
    @GetExchange("/exist/{id}")
    boolean isRestaurantExist(@PathVariable("id") Long restaurantId);
    
    @GetExchange("/short/{id}")
    RestaurantShortInfo getRestaurantShortInfo(@PathVariable("id") Long restaurantId);
}
