package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.function.Executable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.security.access.AccessDeniedException;
import pl.restaurant.language.Language;
import pl.restaurant.restaurantservice.business.service.MessagingPolicy;
import pl.restaurant.restaurantservice.business.service.ReservationPolicy;
import pl.restaurant.restaurantservice.business.service.ReservationServiceImpl;
import pl.restaurant.restaurantservice.business.service.ReservationSlots;
import pl.restaurant.restaurantservice.data.repository.ReservationRepo;
import pl.restaurant.restaurantservice.data.repository.ReservationTableRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantTableEntityRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.BusinessTime;

import java.time.LocalDate;
import java.util.Optional;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Named.named;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ReservationServiceAccessTest {
    private static final LocalDate DAY = LocalDate.of(2026, 12, 28);
    private static final Long OTHER = 4L;
    private static final RestaurantAccess ACCESS = mock(RestaurantAccess.class);
    private static final ReservationRepo RESERVATIONS = mock(ReservationRepo.class);
    private static final ReservationTableRepo TABLES = mock(ReservationTableRepo.class);
    private static final ReservationServiceImpl SERVICE = new ReservationServiceImpl(RESERVATIONS, TABLES,
            mock(RestaurantTableEntityRepo.class), mock(RabbitTemplate.class), mock(RestaurantRepo.class),
            mock(BusinessTime.class), mock(MessagingPolicy.class), mock(ReservationPolicy.class),
            mock(ReservationSlots.class), ACCESS, () -> Language.PL);

    @BeforeEach
    void theCallerMaySeeOnlyTheirOwnRestaurant() {
        doThrow(new AccessDeniedException("other")).when(ACCESS).check(OTHER);
        doThrow(new AccessDeniedException("all")).when(ACCESS).check(null);
        when(TABLES.getRestaurantId(1L)).thenReturn(Optional.of(OTHER));
    }

    static Stream<Arguments> callsForAnotherRestaurant() {
        return Stream.of(
                refused("the details", () -> SERVICE.getReservationInfo(1L)),
                refused("the list of another restaurant", () -> SERVICE.getReservations(DAY, OTHER)),
                refused("the list of all restaurants", () -> SERVICE.getReservations(DAY, null)),
                refused("a removal", () -> SERVICE.deleteReservation(1L))
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("callsForAnotherRestaurant")
    void aCallForAnotherRestaurantIsRefusedBeforeAnythingIsDone(Executable call) {
        assertThrows(AccessDeniedException.class, call);

        verify(RESERVATIONS, never()).deleteById(any());
        verify(TABLES, never()).deleteAllByReservationId(any());
    }

    private static Arguments refused(String name, Executable call) {
        return Arguments.of(named(name, call));
    }
}
