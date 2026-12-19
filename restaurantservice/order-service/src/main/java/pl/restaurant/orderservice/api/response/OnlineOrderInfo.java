package pl.restaurant.orderservice.api.response;

import lombok.*;
import pl.restaurant.orderservice.api.request.Address;
import pl.restaurant.orderservice.data.entity.PaymentMethod;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class OnlineOrderInfo {
    private Long id;
    private RestaurantShortInfo restaurantInfo;
    private String name;
    private String surname;
    private String email;
    private String phoneNr;
    private Address address;
    private Integer floor;
    private Instant orderDate;
    private boolean isPaid;
    private Instant deliveryDate;
    private PaymentMethod paymentMethod;
    private List<OrderInfo> orders;
    private BigDecimal price;
}
