package pl.restaurant.restaurantservice.api.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ReservationShortInfo {
    private Long id;
    private RestaurantShortInfo restaurant;
    private List<Long> tableIds;
    private LocalDateTime fromHour;
    private LocalDateTime toHour;
}
