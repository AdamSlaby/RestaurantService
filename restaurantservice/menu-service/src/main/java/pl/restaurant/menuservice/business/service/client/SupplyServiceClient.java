package pl.restaurant.menuservice.business.service.client;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.service.annotation.PutExchange;
import org.springframework.web.service.annotation.PostExchange;
import pl.restaurant.menuservice.api.response.OrderValidation;

import jakarta.validation.Valid;
import java.util.List;

public interface SupplyServiceClient {

    @PostExchange("/{id}")
    void checkSupplies(@PathVariable("id") Long restaurantId,
                              @RequestBody @Valid OrderValidation order);
    @PutExchange("/update/{id}")
    void updateSupplies(@PathVariable("id") Long restaurantId,
                        @RequestBody @Valid List<OrderValidation> orders,
                        @RequestHeader(value = "Authorization") String authorizationHeader);

    @PutExchange("/rollback/{id}")
    void rollbackOrderSupplies(@PathVariable("id") Long restaurantId,
                               @RequestBody @Valid List<OrderValidation> orders,
                               @RequestHeader(value = "Authorization") String authorizationHeader);
}
