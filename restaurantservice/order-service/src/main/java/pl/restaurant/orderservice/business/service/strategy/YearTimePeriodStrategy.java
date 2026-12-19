package pl.restaurant.orderservice.business.service.strategy;

import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.business.service.statistic.Time;
import pl.restaurant.time.BusinessTime;

import java.time.LocalDate;

public class YearTimePeriodStrategy implements TimePeriodStrategy {
    private final BusinessTime businessTime;

    public YearTimePeriodStrategy(BusinessTime businessTime) {
        this.businessTime = businessTime;
    }

    @Override
    public Time calculateTimePeriod(GenerateChartOptions data) {
        LocalDate first = LocalDate.of(Integer.parseInt(data.getPeriod()), 1, 1);
        return new Time(businessTime.startOf(first), businessTime.startOf(first.plusYears(1)).minusSeconds(1));
    }
}
