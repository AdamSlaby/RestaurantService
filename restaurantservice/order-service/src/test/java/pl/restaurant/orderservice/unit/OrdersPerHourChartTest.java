package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.orderservice.api.response.chart.Chart;
import pl.restaurant.orderservice.api.response.chart.ChartData;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import pl.restaurant.orderservice.business.service.order.OrderService;
import pl.restaurant.orderservice.business.service.statistic.StatisticServiceImpl;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.ClockBusinessTime;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class OrdersPerHourChartTest {

    @Test
    void countsEachOrderInItsHourOnTheRestaurantsClock() {
        OrderService orderService = mock(OrderService.class);
        when(orderService.getOrderAmountFromHours(any(), any(), any(), any())).thenReturn(new ArrayList<>(List.of(
                Instant.parse("2026-12-18T17:30:00Z"),
                Instant.parse("2026-07-14T17:30:00Z"),
                Instant.parse("2026-07-14T17:45:00Z"),
                Instant.parse("2026-12-18T22:15:00Z"),
                Instant.parse("2026-12-18T05:00:00Z"))));
        StatisticServiceImpl service = new StatisticServiceImpl(orderService, new ClockBusinessTime(
                Clock.fixed(Instant.parse("2026-12-18T12:00:00Z"), ZoneOffset.UTC), () -> ZoneId.of("Europe/Warsaw")),
                mock(RestaurantAccess.class));

        Chart chart = service.getOrderAmountFromHours(1L, Instant.EPOCH, Instant.EPOCH, OrderType.ALL);

        assertThat(chart.getSeries()).extracting(ChartData::getName)
                .containsExactlyElementsOf(IntStream.range(0, 24).mapToObj(hour -> hour + ":00").toList());
        Map<String, Long> counts = chart.getSeries().stream()
                .collect(Collectors.toMap(ChartData::getName, ChartData::getValue));
        assertThat(counts).containsEntry("18:00", 1L).containsEntry("19:00", 2L).containsEntry("17:00", 0L)
                .containsEntry("6:00", 1L).containsEntry("23:00", 1L);
    }
}
