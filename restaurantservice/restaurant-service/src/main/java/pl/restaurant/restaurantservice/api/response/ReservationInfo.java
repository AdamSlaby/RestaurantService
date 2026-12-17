package pl.restaurant.restaurantservice.api.response;

import lombok.*;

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
    private String email;
    private String phoneNr;
    private LocalDateTime fromHour;
    private LocalDateTime toHour;
}
