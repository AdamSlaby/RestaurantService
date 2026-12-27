package pl.restaurant.orderservice.api.response;

import lombok.*;
import pl.restaurant.orderservice.api.response.chart.OrderType;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ActiveOrder {
    private Long id;
    private List<DishShortInfo> dishesInfo;
    private OrderType orderType;
    private Instant orderDate;
}
