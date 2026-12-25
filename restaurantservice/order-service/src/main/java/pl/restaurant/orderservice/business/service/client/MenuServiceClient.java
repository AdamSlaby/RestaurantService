package pl.restaurant.orderservice.business.service.client;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.service.annotation.PostExchange;
import pl.restaurant.orderservice.api.request.Order;

import jakarta.validation.Valid;
import java.util.List;

public interface MenuServiceClient {
    @PostExchange("/meal/meals/{id}")
    String validateOrders(@PathVariable("id") Long restaurantId,
                          @RequestBody @Valid List<Order> orders,
                          @RequestHeader("Authorization") String authorizationHeader);

    @PostExchange("/meal/rollback/{id}")
    void rollbackOrderSupplies(@PathVariable("id") Long restaurantId,
                               @RequestBody @Valid List<Order> orders,
                               @RequestHeader("Authorization") String authorizationHeader);
}
