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

    @NotNull(message = "Liczba miejsc przy stole jest wymagana")
    private int seatsNr;
}
