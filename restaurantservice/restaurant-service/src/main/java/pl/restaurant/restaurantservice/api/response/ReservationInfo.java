package pl.restaurant.restaurantservice.api.response;

import lombok.*;
import pl.restaurant.logging.Sensitive;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ReservationInfo {
    private Long id;
    private List<Long> tableIds;
    private String name;
    private String surname;
    @Sensitive
    private String email;
    @Sensitive
    private String phoneNr;
    private LocalDateTime fromHour;
    private LocalDateTime toHour;
}
