package pl.restaurant.restaurantservice.api.response;

import lombok.*;

import jakarta.validation.constraints.NotNull;

@Getter
@Setter
@ToString
@EqualsAndHashCode
@AllArgsConstructor
@NoArgsConstructor
public class Table {
    private Long id;

    @NotNull(message = "errors.table.seatsRequired")
    private int seatsNr;
}
