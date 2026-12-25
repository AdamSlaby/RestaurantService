package pl.restaurant.menuservice.business.service.client;

import org.springframework.web.service.annotation.GetExchange;

import java.util.List;

public interface OrderServiceClient {
    @GetExchange("/best")
    List<Integer> getMostPopularMeals();
}
