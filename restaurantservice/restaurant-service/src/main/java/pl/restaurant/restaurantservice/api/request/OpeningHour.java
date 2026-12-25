package pl.restaurant.restaurantservice.api.request;

import lombok.*;

import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;

@Getter
@Setter
@Builder
@ToString
@AllArgsConstructor
@NoArgsConstructor
public class OpeningHour {
    private Long hourId;

    @NotNull(message = "errors.openingHours.dayRequired")
    private Integer weekDayNr;

    @NotNull(message = "errors.openingHours.fromRequired")
    private LocalTime fromHour;

    @NotNull(message = "errors.openingHours.toRequired")
    private LocalTime toHour;
}
