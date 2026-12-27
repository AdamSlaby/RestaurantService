package pl.restaurant.orderservice.api.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import pl.restaurant.orderservice.api.response.chart.OrderType;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class OrderShortInfo {
    private Long id;
    private OrderType type;
    private BigDecimal price;
    private Instant orderDate;
    private boolean isCompleted;

    public OrderShortInfo(Long id, OrderType type, BigDecimal price, Instant orderDate, Instant dateTime) {
        this.id = id;
        this.type = type;
        this.price = price;
        this.orderDate = orderDate;
        this.isCompleted = dateTime != null;
    }
}
