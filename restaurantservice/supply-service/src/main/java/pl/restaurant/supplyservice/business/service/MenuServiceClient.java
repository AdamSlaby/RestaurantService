package pl.restaurant.supplyservice.business.service;

import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.service.annotation.PostExchange;

import jakarta.validation.constraints.NotNull;
import java.util.List;

public interface MenuServiceClient {
    @PostExchange("/ingredient/exists")
    boolean isIngredientsExists(@RequestBody List<@NotNull Integer> ingredientIds,
                                @RequestHeader(value = "Authorization") String authorizationHeader);

    @PostExchange("/ingredient/name")
    Integer getIngredient(@RequestBody String ingredient,
                          @RequestHeader(value = "Authorization") String authorizationHeader);
}
