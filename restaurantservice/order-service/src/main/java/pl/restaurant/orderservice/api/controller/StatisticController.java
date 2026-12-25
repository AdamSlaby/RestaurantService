package pl.restaurant.orderservice.api.controller;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.api.response.chart.Chart;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.business.service.statistic.RestaurantAccess;
import pl.restaurant.orderservice.business.service.statistic.StatisticService;

import jakarta.validation.Valid;
import java.math.BigDecimal;
import pl.restaurant.time.BusinessTime;

import java.time.Instant;

@RestController
@RequestMapping("/statistic")
@AllArgsConstructor
public class StatisticController {
    private StatisticService statisticService;
    private BusinessTime businessTime;
    private RestaurantAccess restaurantAccess;

    @GetMapping("/income")
    public BigDecimal getTodayIncome(@RequestParam(value = "rId", required = false) Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return statisticService.getTodayIncome(restaurantId);
    }

    @GetMapping("/orders")
    public Integer getTodayDeliveredOrdersAmount(@RequestParam(value = "rId", required = false) Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return statisticService.getTodayDeliveredOrders(restaurantId);
    }

    @GetMapping("/meals")
    public Integer getTodayDeliveredMealsAmount(@RequestParam(value = "rId", required = false) Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return statisticService.getTodayDeliveredMealsAmount(restaurantId);
    }

    @GetMapping("/active")
    public Integer getActiveOrdersAmount(@RequestParam(value = "rId", required = false) Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return statisticService.getActiveOrdersAmount(restaurantId);
    }

    @GetMapping("/hours")
    public Chart getOrderAmountFromHours(@RequestParam(value = "rId", required = false) Long restaurantId) {
        restaurantAccess.check(restaurantId);
        Instant from = businessTime.startOf(businessTime.today());
        Instant to = businessTime.startOf(businessTime.today().plusDays(1));
        return statisticService.getOrderAmountFromHours(restaurantId, from, to, OrderType.ALL);
    }

    @PostMapping("/")
    public Chart getStatistics(@RequestBody @Valid GenerateChartOptions data) {
        restaurantAccess.check(data.getPlaceId());
        return statisticService.getStatistics(data);
    }
}
