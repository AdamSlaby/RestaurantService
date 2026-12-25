package pl.restaurant.orderservice.business.service.order;

import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.api.request.OrderFilters;
import pl.restaurant.orderservice.api.response.ActiveOrder;
import pl.restaurant.orderservice.api.response.OrderListView;
import pl.restaurant.orderservice.api.response.OrdersInfo;
import pl.restaurant.orderservice.api.response.chart.ChartData;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.business.service.statistic.Time;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public interface OrderService {
    OrderListView getOrderList(OrderFilters filters);

    Long getRestaurantId(Long orderId, OrderType type);

    OrdersInfo getOrderInfo(Long orderId, OrderType type);

    List<ActiveOrder> getActiveOrders(Long restaurantId);

    List<Integer> getMostPopularMeals();

    BigDecimal getTodayIncome(Long restaurantId);

    Integer getTodayDeliveredOrders(Long restaurantId);

    Integer getTodayDeliveredMealsAmount(Long restaurantId);

    Integer getActiveOrdersAmount(Long restaurantId);

    List<Instant> getOrderAmountFromHours(Long restaurantId, Instant from, Instant to, OrderType type);

    Map<OrderType, Long> getCompareOrderChart(Time time, GenerateChartOptions data);

    Map<OrderType, BigDecimal> getCompareOrderIncomeChart(Time time, GenerateChartOptions data);

    List<ChartData> getPaymentMethodAmountChart(Time time, GenerateChartOptions data);

    List<ChartData> getDishAmountChart(Time time, GenerateChartOptions data);

    List<ChartData> getDishIncomeChart(Time time, GenerateChartOptions data);

    List<ChartData> getOrdersAmountWithDishesAmountChart(Time time, GenerateChartOptions data);

    List<ChartData> getAvgCompletionTimeWithDishesAmountChart(Time time, GenerateChartOptions data);
}
