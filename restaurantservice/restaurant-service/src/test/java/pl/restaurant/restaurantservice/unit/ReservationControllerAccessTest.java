package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.function.Executable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.security.access.AccessDeniedException;
import pl.restaurant.restaurantservice.api.controller.ReservationController;
import pl.restaurant.restaurantservice.business.service.ReservationService;
import pl.restaurant.security.RestaurantAccess;

import java.time.LocalDateTime;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Named.named;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ReservationControllerAccessTest {
    private static final LocalDateTime DAY = LocalDateTime.of(2026, 12, 28, 0, 0);
    private static final Long OTHER = 4L;
    private static final RestaurantAccess ACCESS = mock(RestaurantAccess.class);
    private static final ReservationService RESERVATIONS = mock(ReservationService.class);
    private static final ReservationController CONTROLLER = new ReservationController(RESERVATIONS, ACCESS);

    @BeforeEach
    void theCallerMaySeeOnlyTheirOwnRestaurant() {
        doThrow(new AccessDeniedException("other")).when(ACCESS).check(OTHER);
        doThrow(new AccessDeniedException("all")).when(ACCESS).check(null);
        when(RESERVATIONS.getRestaurantId(1L)).thenReturn(OTHER);
    }

    static Stream<Arguments> callsForAnotherRestaurant() {
        return Stream.of(
                refused("the details", () -> CONTROLLER.getReservationInfo(1L)),
                refused("the list of another restaurant", () -> CONTROLLER.getReservations(DAY, OTHER)),
                refused("the list of all restaurants", () -> CONTROLLER.getReservations(DAY, null)),
                refused("a removal", () -> CONTROLLER.deleteReservation(1L))
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("callsForAnotherRestaurant")
    void aCallForAnotherRestaurantIsRefusedBeforeAnythingIsDone(Executable call) {
        assertThrows(AccessDeniedException.class, call);
    }

    private static Arguments refused(String name, Executable call) {
        return Arguments.of(named(name, call));
    }
}
