package pl.restaurant.orderservice.api.response.chart;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Chart {
    private String Xlabel;
    private String Ylabel;
    private String name;
    private List<ChartData> series;

    @JsonProperty("Xlabel")
    public String getXlabel() {
        return Xlabel;
    }

    @JsonProperty("Ylabel")
    public String getYlabel() {
        return Ylabel;
    }
}
