package pl.restaurant.employeeservice.api.request;

import lombok.*;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Schedule {
    @NotNull(message = "errors.employee.required")
    @Min(value = 1, message = "errors.employee.invalid")
    private Long employeeId;

    @NotNull(message = "errors.schedule.startRequired")
    private LocalDateTime startShift;

    @NotNull(message = "errors.schedule.endRequired")
    private LocalDateTime endShift;
}
