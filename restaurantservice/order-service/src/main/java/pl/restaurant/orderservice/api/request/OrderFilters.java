package pl.restaurant.orderservice.api.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class OrderFilters {
    private Long restaurantId;
    private Long orderId;

    @NotNull(message = "Typ zamównienia nie może być pusty")
    private OrderType type;
    private LocalDateTime orderDate;
    private Boolean isCompleted;

    @Valid
    private SortEvent sortEvent;
    private int pageNr;
}
