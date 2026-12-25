package pl.restaurant.orderservice.business.service.client;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.service.annotation.GetExchange;
import pl.restaurant.orderservice.api.response.DeliveryTerms;
import pl.restaurant.orderservice.api.response.RestaurantShortInfo;

public interface RestaurantServiceClient {
    @GetExchange("/exist/{id}")
    boolean isRestaurantExist(@PathVariable("id") Long restaurantId);
    
    @GetExchange("/short/{id}")
    RestaurantShortInfo getRestaurantShortInfo(@PathVariable("id") Long restaurantId);

    @GetExchange("/exist/table/{id}")
    boolean isRestaurantTableExists(@PathVariable("id") Long restaurantId,
                                           @RequestParam("tableId") Long tableId);

    @GetExchange("/delivery-terms/{id}")
    DeliveryTerms getDeliveryTerms(@PathVariable("id") Long restaurantId);
}
