package pl.restaurant.orderservice.api.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import pl.restaurant.orderservice.api.response.chart.OrderType;
import java.time.LocalDate;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class OrderFilters {
    private Long restaurantId;
    private Long orderId;

    @NotNull(message = "errors.order.typeRequired")
    private OrderType type;
    private LocalDate orderDate;
    private Boolean isCompleted;

    @Valid
    private SortEvent sortEvent;
    private int pageNr;
}
