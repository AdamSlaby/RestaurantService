package pl.restaurant.newsservice.business.service;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.service.annotation.GetExchange;

public interface EmployeeServiceClient {
    @GetExchange("/exist/{id}")
    boolean isAdminEmployeeExist(@PathVariable("id") Long employeeId);

    @GetExchange("/name/{id}")
    String getEmployeeFullName(@RequestHeader(value = "Authorization", required = true) String authorizationHeader,
                               @PathVariable("id") Long employeeId);
}
