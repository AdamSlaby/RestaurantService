package pl.restaurant.orderservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import pl.restaurant.orderservice.api.controller.StatisticController;
import pl.restaurant.orderservice.api.response.chart.Chart;
import pl.restaurant.orderservice.business.service.statistic.StatisticService;
import pl.restaurant.time.ClockBusinessTime;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

class ChartJsonTest {

    @Test
    void axisLabelsAreSentUnderTheNamesTheFrontendReads() throws Exception {
        StatisticService service = mock(StatisticService.class);
        when(service.getOrderAmountFromHours(any(), any(), any(), any())).thenReturn(Chart.builder()
                .Xlabel("Godzina").Ylabel("Liczba zamówień").name("Liczba zamówień w zależności od godziny")
                .series(List.of()).build());
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new StatisticController(service,
                new ClockBusinessTime(Clock.systemUTC(), () -> ZoneId.of("Europe/Warsaw")), restaurantId -> { })).build();

        String json = new String(mvc.perform(get("/statistic/hours")).andReturn().getResponse().getContentAsByteArray(),
                StandardCharsets.UTF_8);

        assertThat(json).contains("\"Xlabel\":\"Godzina\"", "\"Ylabel\":\"Liczba zamówień\"")
                .doesNotContain("\"xlabel\"", "\"ylabel\"");
    }
}
