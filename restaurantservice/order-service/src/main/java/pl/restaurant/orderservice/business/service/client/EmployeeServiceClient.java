package pl.restaurant.orderservice.business.service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(name = "EMPLOYEE-SERVICE")
public interface EmployeeServiceClient {
    @GetMapping("/own/restaurant")
    Long getOwnRestaurantId(@RequestHeader("Authorization") String authorizationHeader);
}
