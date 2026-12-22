package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.restaurantservice.api.mapper.ReservationMapper;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ReservationLengthTest {
    @Test
    void aReservationEndsAfterTheConfiguredLength() {
        Reservation reservation = Reservation.builder().restaurantId(1L).name("Jan").surname("Kowalski").phoneNr("600700800")
                .email("jan@example.com").fromHour(LocalDateTime.of(2026, 12, 28, 13, 0)).peopleNr(2).tableIds(List.of(5L)).build();

        ReservationEntity entity = ReservationMapper.mapObjectToData(reservation, Duration.ofHours(3));

        assertThat(entity.getFromHour()).isEqualTo(LocalDateTime.of(2026, 12, 28, 13, 0));
        assertThat(entity.getToHour()).isEqualTo(LocalDateTime.of(2026, 12, 28, 16, 0));
    }
}
