package pl.restaurant.orderservice.business.service.strategy;

import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.business.service.statistic.Time;
import pl.restaurant.time.BusinessTime;

import java.time.LocalDate;
import java.time.YearMonth;

public class MonthTimePeriodStrategy implements TimePeriodStrategy {
    private final BusinessTime businessTime;

    public MonthTimePeriodStrategy(BusinessTime businessTime) {
        this.businessTime = businessTime;
    }

    @Override
    public Time calculateTimePeriod(GenerateChartOptions data) {
        LocalDate first = YearMonth.parse(data.getPeriod()).atDay(1);
        return new Time(businessTime.startOf(first), businessTime.startOf(first.plusMonths(1)).minusSeconds(1));
    }
}
