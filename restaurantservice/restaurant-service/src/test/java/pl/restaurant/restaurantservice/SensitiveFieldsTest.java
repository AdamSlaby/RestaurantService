package pl.restaurant.restaurantservice;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.check.SensitiveFieldsCheck;
import pl.restaurant.logging.masking.PayloadMasker;
import pl.restaurant.restaurantservice.api.request.Address;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.api.request.Restaurant;
import pl.restaurant.restaurantservice.api.response.ReservationEmailInfo;
import pl.restaurant.restaurantservice.api.response.ReservationInfo;
import pl.restaurant.restaurantservice.api.response.RestaurantInfo;
import pl.restaurant.restaurantservice.api.response.RestaurantShortInfo;
import pl.restaurant.testdatabase.PostgresTest;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class SensitiveFieldsTest extends PostgresTest {
    @Autowired
    private PayloadLoggingPolicy policy;

    @Autowired
    private PayloadMasker masker;

    @Test
    void everyFieldOfALoggedTypeThatLooksPersonalIsMaskedOrAllowed() {
        SensitiveFieldsCheck.inPackages("pl.restaurant.restaurantservice.api.request", "pl.restaurant.restaurantservice.api.response")
                .allowing(Address.class, "city", "street", "houseNr", "flatNr", "postcode")
                .allowing(Restaurant.class, "address", "email", "phoneNr")
                .allowing(RestaurantInfo.class, "address", "email", "phoneNr")
                .allowing(RestaurantShortInfo.class, "city", "street")
                .assertMaskedBy(policy);
    }

    @Test
    void aReservationIsLoggedWithTheGuestsContactDataMaskedAndTheNameVisible() {
        Reservation reservation = Reservation.builder().restaurantId(1L).name("Jan").surname("Kowalski").phoneNr("600700800")
                .email("jan@example.com").fromHour(LocalDateTime.of(2026, 12, 24, 18, 0)).peopleNr(2).tableIds(List.of(3L)).build();
        ReservationInfo info = ReservationInfo.builder().id(7L).name("Jan").email("jan@example.com").phoneNr("600700800").build();
        ReservationEmailInfo message = ReservationEmailInfo.builder().id(7L).name("Jan").email("jan@example.com").phoneNr("600700800").build();

        for (Object logged : List.of(reservation, info, message)) {
            assertThat(masker.mask(logged)).contains("\"name\":\"Jan\"", "\"email\":\"***\"", "\"phoneNr\":\"***\"")
                    .doesNotContain("jan@example.com", "600700800");
        }
    }

    @Test
    void theRestaurantsOwnContactDataStaysVisible() {
        RestaurantInfo restaurant = RestaurantInfo.builder().email("kontakt@restauracja.example").phoneNr("123456789")
                .address(new Address("Kraków", "Długa", "1", null, "30-001")).build();

        assertThat(masker.mask(restaurant)).contains("\"email\":\"kontakt@restauracja.example\"", "\"phoneNr\":\"123456789\"",
                "\"city\":\"Kraków\"", "\"street\":\"Długa\"");
    }
}
