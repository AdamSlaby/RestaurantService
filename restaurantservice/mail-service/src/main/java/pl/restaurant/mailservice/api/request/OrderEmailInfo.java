package pl.restaurant.mailservice.api.request;

import lombok.*;
import pl.restaurant.logging.Sensitive;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class OrderEmailInfo {
    private Long id;
    private RestaurantShortInfo restaurantInfo;
    private String name;
    private String surname;
    @Sensitive
    private String email;
    @Sensitive
    private String phoneNr;
    @Sensitive
    private Address address;
    private Integer floor;
    private String paymentMethod;
    private List<OrderInfo> orders;
    private BigDecimal price;
}
