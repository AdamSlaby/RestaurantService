package pl.restaurant.employeeservice.api.response;

import lombok.*;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ScheduleInfo {
    @NotNull(message = "errors.schedule.required")
    @Min(value = 1, message = "errors.schedule.invalid")
    private Long id;

    @NotNull(message = "errors.schedule.startRequired")
    private LocalDateTime startShift;

    @NotNull(message = "errors.schedule.endRequired")
    private LocalDateTime endShift;
}
