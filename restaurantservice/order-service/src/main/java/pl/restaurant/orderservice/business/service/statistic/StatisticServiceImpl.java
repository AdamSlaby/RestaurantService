package pl.restaurant.orderservice.business.service.statistic;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.api.response.chart.Chart;
import pl.restaurant.orderservice.api.response.chart.ChartData;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.api.response.chart.PeriodType;
import pl.restaurant.orderservice.business.service.order.OrderService;
import pl.restaurant.orderservice.business.service.strategy.DayTimePeriodStrategy;
import pl.restaurant.orderservice.business.service.strategy.MonthTimePeriodStrategy;
import pl.restaurant.orderservice.business.service.strategy.TimePeriodStrategyContext;
import pl.restaurant.orderservice.business.service.strategy.YearTimePeriodStrategy;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.BusinessTime;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@AllArgsConstructor
public class StatisticServiceImpl implements StatisticService {
    private static final int HOURS_OF_A_DAY = 24;

    private OrderService orderService;
    private BusinessTime businessTime;
    private RestaurantAccess restaurantAccess;

    @Override
    public BigDecimal getTodayIncome(Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return orderService.getTodayIncome(restaurantId);
    }

    @Override
    public Integer getTodayDeliveredOrders(Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return orderService.getTodayDeliveredOrders(restaurantId);
    }

    @Override
    public Integer getTodayDeliveredMealsAmount(Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return orderService.getTodayDeliveredMealsAmount(restaurantId);
    }

    @Override
    public Integer getActiveOrdersAmount(Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return orderService.getActiveOrdersAmount(restaurantId);
    }

    @Override
    public Chart getOrderAmountFromHours(Long restaurantId, Instant from, Instant to, OrderType type) {
        restaurantAccess.check(restaurantId);
        return ordersByHourChart(restaurantId, from, to, type);
    }

    private Chart ordersByHourChart(Long restaurantId, Instant from, Instant to, OrderType type) {
        List<Instant> orders = orderService.getOrderAmountFromHours(restaurantId, from, to, type);
        Map<Integer, Long> ordersByHour = orders.stream()
                .collect(Collectors.groupingBy(time -> time.atZone(businessTime.zone()).getHour(), Collectors.counting()));
        return Chart.builder()
                .Xlabel("statistics.chart.axis.hour")
                .Ylabel("statistics.chart.axis.orders")
                .name("statistics.chart.title.ordersByHour")
                .series(IntStream.range(0, HOURS_OF_A_DAY)
                        .mapToObj(hour -> new ChartData(hour + ":00", ordersByHour.getOrDefault(hour, 0L)))
                        .toList())
                .build();
    }

    @Override
    public Chart getStatistics(GenerateChartOptions data) {
        restaurantAccess.check(data.getPlaceId());
        Time time = setTime(data);
        switch (data.getChartName()) {
            case COMPARE_ORDERS_AMOUNT:
                return getCompareOrderChart(time, data);
            case COMPARE_ORDERS_INCOME:
                return getCompareOrderIncomeChart(time, data);
            case ORDERS_AMOUNT_USING_DIFFERENT_PAYMENT_METHODS:
                return getPaymentMethodAmountChart(time, data);
            case ORDERS_AMOUNT_IN_DIFFERENT_HOURS:
                return getOrdersInHoursChart(time, data);
            case SOLD_DISH_AMOUNT:
                return getDishAmountChart(time, data);
            case SOLD_DISH_INCOME:
                return getDishIncomeChart(time, data);
            case AVERAGE_COMPLETION_ORDER_TIME_DEPENDS_ON_DISHES_AMOUNT:
                return getAvgCompletionTimeWithDishesAmountChart(time, data);
            case ORDERS_AMOUNT_CONSIDERING_DISHES_AMOUNT_IN_EACH:
                return getOrdersAmountWithDishesAmountChart(time, data);
            default:
                throw new RuntimeException("Invalid chart name");
        }
    }

    private Chart getAvgCompletionTimeWithDishesAmountChart(Time time, GenerateChartOptions data) {
        List<ChartData> list = orderService.getAvgCompletionTimeWithDishesAmountChart(time, data);
        return Chart.builder()
                .Xlabel("statistics.chart.axis.dishesInOrder")
                .Ylabel("statistics.chart.axis.averageMinutes")
                .name("statistics.chart.title.averageCompletionTime")
                .series(list)
                .build();
    }

    private Chart getOrdersAmountWithDishesAmountChart(Time time, GenerateChartOptions data) {
        List<ChartData> list = orderService.getOrdersAmountWithDishesAmountChart(time, data);
        return Chart.builder()
                .Xlabel("statistics.chart.axis.dishesInOrder")
                .Ylabel("statistics.chart.axis.orders")
                .name("statistics.chart.title.ordersByDishCount")
                .series(list)
                .build();
    }

    private Chart getDishIncomeChart(Time time, GenerateChartOptions data) {
        List<ChartData> list = orderService.getDishIncomeChart(time, data);
        return Chart.builder()
                .Xlabel("statistics.chart.axis.dish")
                .Ylabel("statistics.chart.axis.dishIncome")
                .name("statistics.chart.title.soldDishIncome")
                .series(list)
                .build();
    }

    private Chart getDishAmountChart(Time time, GenerateChartOptions data) {
        List<ChartData> list = orderService.getDishAmountChart(time, data);
        return Chart.builder()
                .Xlabel("statistics.chart.axis.dish")
                .Ylabel("statistics.chart.axis.soldDishes")
                .name("statistics.chart.title.soldDishAmount")
                .series(list)
                .build();
    }

    private Chart getOrdersInHoursChart(Time time, GenerateChartOptions data) {
        return ordersByHourChart(data.getPlaceId(), time.getFrom(), time.getTo(), data.getOrderType());
    }

    private Chart getPaymentMethodAmountChart(Time time, GenerateChartOptions data) {
        List<ChartData> list = orderService.getPaymentMethodAmountChart(time, data);
        return Chart.builder()
                .Xlabel("statistics.chart.axis.paymentMethod")
                .Ylabel("statistics.chart.axis.orders")
                .name("statistics.chart.title.ordersByPaymentMethod")
                .series(list)
                .build();
    }

    private Chart getCompareOrderIncomeChart(Time time, GenerateChartOptions data) {
        Map<OrderType, BigDecimal> map = orderService.getCompareOrderIncomeChart(time, data);
        return Chart.builder()
                .Xlabel("statistics.chart.axis.orderType")
                .Ylabel("statistics.chart.axis.orderIncome")
                .name("statistics.chart.title.compareOrdersIncome")
                .series(map.entrySet().stream()
                        .map(e -> new ChartData(e.getKey().name(), e.getValue().longValue()))
                        .collect(Collectors.toList()))
                .build();
    }

    private Chart getCompareOrderChart(Time time, GenerateChartOptions data) {
        Map<OrderType, Long> map = orderService.getCompareOrderChart(time, data);
        return Chart.builder()
                .Xlabel("statistics.chart.axis.orderType")
                .Ylabel("statistics.chart.axis.orders")
                .name("statistics.chart.title.compareOrdersAmount")
                .series(map.entrySet().stream()
                        .map(e -> new ChartData(e.getKey().name(), e.getValue()))
                        .collect(Collectors.toList()))
                .build();
    }

    private Time setTime(GenerateChartOptions data) {
        TimePeriodStrategyContext context = new TimePeriodStrategyContext();
        if (data.getPeriodType() == PeriodType.DAY)
            context.setStrategy(new DayTimePeriodStrategy(businessTime));
        else if (data.getPeriodType() == PeriodType.MONTH)
            context.setStrategy(new MonthTimePeriodStrategy(businessTime));
        else if (data.getPeriodType() == PeriodType.YEAR)
            context.setStrategy(new YearTimePeriodStrategy(businessTime));
        return context.execute(data);
    }
}
