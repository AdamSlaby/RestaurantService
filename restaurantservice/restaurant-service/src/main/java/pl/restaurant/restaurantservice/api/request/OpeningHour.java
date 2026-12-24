package pl.restaurant.restaurantservice.api.request;

import lombok.*;
import org.springframework.format.annotation.DateTimeFormat;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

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
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private LocalDateTime fromHour;

    @NotNull(message = "errors.openingHours.toRequired")
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private LocalDateTime toHour;
}
