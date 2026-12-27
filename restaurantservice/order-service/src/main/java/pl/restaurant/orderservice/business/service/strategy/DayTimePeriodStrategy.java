package pl.restaurant.orderservice.business.service.strategy;

import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.business.service.statistic.Time;
import pl.restaurant.time.BusinessTime;

import java.time.LocalDate;

public class DayTimePeriodStrategy implements TimePeriodStrategy {
    private final BusinessTime businessTime;

    public DayTimePeriodStrategy(BusinessTime businessTime) {
        this.businessTime = businessTime;
    }

    @Override
    public Time calculateTimePeriod(GenerateChartOptions data) {
        LocalDate day = LocalDate.parse(data.getPeriod());
        return new Time(businessTime.startOf(day), businessTime.startOf(day.plusDays(1)));
    }
}
