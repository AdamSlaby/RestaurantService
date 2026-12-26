package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import pl.restaurant.language.Language;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.api.response.ReservationEmailInfo;
import pl.restaurant.restaurantservice.api.response.RestaurantShortInfo;
import pl.restaurant.restaurantservice.business.service.MessagingPolicy;
import pl.restaurant.restaurantservice.business.service.ReservationServiceImpl;
import pl.restaurant.restaurantservice.business.service.ReservationSlots;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableEntity;
import pl.restaurant.restaurantservice.data.repository.ReservationRepo;
import pl.restaurant.restaurantservice.data.repository.ReservationTableRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantTableEntityRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.BusinessTime;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ReservationMessageTest {
    private final ReservationRepo reservationRepo = mock(ReservationRepo.class);
    private final ReservationTableRepo reservationTableRepo = mock(ReservationTableRepo.class);
    private final RestaurantRepo restaurantRepo = mock(RestaurantRepo.class);
    private final RabbitTemplate rabbitTemplate = mock(RabbitTemplate.class);
    private final MessagingPolicy messaging = () -> "bookings-test";
    private final ReservationSlots slots = mock(ReservationSlots.class);
    private final RestaurantTableEntityRepo restaurantTableRepo = mock(RestaurantTableEntityRepo.class);
    private final ReservationServiceImpl service = new ReservationServiceImpl(reservationRepo, reservationTableRepo,
            restaurantTableRepo, rabbitTemplate, restaurantRepo, mock(BusinessTime.class), messaging,
            () -> Duration.ofHours(2), slots, mock(RestaurantAccess.class), () -> Language.EN);

    @Test
    void aSavedReservationIsPublishedToTheConfiguredQueueInTheGuestsLanguage() {
        Reservation reservation = Reservation.builder().restaurantId(1L).name("Jan").surname("Kowalski").phoneNr("600700800")
                .email("jan@example.com").fromHour(LocalDateTime.of(2026, 12, 28, 12, 0)).peopleNr(2).tableIds(List.of(5L)).build();
        when(slots.startsOn(LocalDate.of(2026, 12, 28), 1L)).thenReturn(List.of(reservation.getFromHour()));
        when(restaurantTableRepo.lockTables(eq(1L), any())).thenReturn(List.of(new RestaurantTableEntity()));
        when(reservationTableRepo.countOverlapping(any(), anyList(), any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(0L);
        when(reservationRepo.save(any(ReservationEntity.class))).thenAnswer(invocation -> {
            ReservationEntity saved = invocation.getArgument(0);
            saved.setReservationId(18L);
            return saved;
        });
        when(restaurantRepo.getRestaurant(1L)).thenReturn(Optional.of(new RestaurantShortInfo(1L, "Kielce", "Warszawska")));

        service.addReservation(reservation);

        verify(rabbitTemplate).convertAndSend(eq("bookings-test"), (Object) argThat((ReservationEmailInfo message) -> message.getLanguage() == Language.EN));
    }
}
