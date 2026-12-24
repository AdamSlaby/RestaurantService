package pl.restaurant.employeeservice.api.request;

import lombok.*;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class SortEvent {
    @NotBlank(message = "errors.sort.columnRequired")
    @Pattern(regexp = "^[a-zA-Z]*$", message = "errors.sort.columnInvalid")
    private String column;

    @NotNull(message = "errors.sort.directionRequired")
    private SortDirection direction;
}
