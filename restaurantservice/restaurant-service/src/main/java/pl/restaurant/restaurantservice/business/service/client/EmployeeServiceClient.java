package pl.restaurant.restaurantservice.business.service.client;

import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.service.annotation.GetExchange;

public interface EmployeeServiceClient {
    @GetExchange("/own/restaurant")
    Long getOwnRestaurantId(@RequestHeader("Authorization") String authorizationHeader);
}
