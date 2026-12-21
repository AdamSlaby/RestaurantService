package pl.restaurant.restaurantservice.api.controller;

import lombok.AllArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import pl.restaurant.restaurantservice.api.request.Restaurant;
import pl.restaurant.restaurantservice.api.response.RestaurantInfo;
import pl.restaurant.restaurantservice.api.response.RestaurantShortInfo;
import pl.restaurant.restaurantservice.api.response.Table;
import pl.restaurant.restaurantservice.business.service.RestaurantService;

import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.List;

@RestController
@AllArgsConstructor
public class RestaurantController {
    private RestaurantService restaurantService;

    @GetMapping("/info/{id}")
    public RestaurantInfo getRestaurantInfo(@PathVariable Long id) {
        return restaurantService.getRestaurantInfo(id);
    }

    @GetMapping("/fee/{id}")
    public BigDecimal getRestaurantDeliveryFee(@PathVariable Long id) {
        return restaurantService.getRestaurantDeliveryFee(id);
    }

    @GetMapping("/exist/{id}")
    public boolean isRestaurantExists(@PathVariable Long id) {
        return restaurantService.isRestaurantExist(id);
    }

    @GetMapping("/exist/table/{id}")
    public boolean isRestaurantTableExists(@PathVariable("id") Long restaurantId,
                                           @RequestParam("tableId") Long tableId) {
        return restaurantService.isRestaurantTableExist(restaurantId, tableId);
    }

    @GetMapping("/table")
    public Table getTable(@RequestParam("seats") Integer seats, @RequestParam("restaurantId") Long restaurantId) {
        return restaurantService.getRestaurantTable(seats, restaurantId);
    }

    @GetMapping("/details/{id}")
    public Restaurant getRestaurantDetailedInfo(@PathVariable Long id) {
        return restaurantService.getRestaurantDetailedInfo(id);
    }

    @GetMapping("/short/{id}")
    public RestaurantShortInfo getRestaurantShortInfo(@PathVariable Long id) {
        return restaurantService.getRestaurantShortInfo(id);
    }

    @GetMapping("/tables/{id}")
    public List<Long> getAllTables(@PathVariable("id") Long restaurantId) {
        return restaurantService.getAllTables(restaurantId);
    }

    @GetMapping()
    public List<RestaurantShortInfo> getAllRestaurants() {
        return restaurantService.getAllRestaurants();
    }

    @PostMapping("/new")
    public void addRestaurant(@RequestBody @Valid Restaurant restaurant) {
        restaurantService.addRestaurant(restaurant);
    }

    @PutMapping("/{id}")
    public void updateRestaurant(@RequestBody @Valid Restaurant restaurant, @PathVariable Long id) {
        restaurantService.updateRestaurant(id, restaurant);
    }

    @DeleteMapping("/table")
    public void removeTable(@RequestParam("tableId") Long tableId, @RequestParam("restaurantId") Long restaurantId) {
        restaurantService.removeTableFromRestaurant(tableId, restaurantId);
    }
}
