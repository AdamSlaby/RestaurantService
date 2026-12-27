package pl.restaurant.mailservice;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.check.SensitiveFieldsCheck;
import pl.restaurant.logging.masking.PayloadMasker;
import pl.restaurant.mailservice.api.request.Address;
import pl.restaurant.mailservice.api.request.MailInfo;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;
import pl.restaurant.mailservice.api.request.RestaurantShortInfo;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class SensitiveFieldsTest {
    @Autowired
    private PayloadLoggingPolicy policy;

    @Autowired
    private PayloadMasker masker;

    @Test
    void everyFieldOfALoggedTypeThatLooksPersonalIsMaskedOrAllowed() {
        SensitiveFieldsCheck.inPackages("pl.restaurant.mailservice.api.request")
                .allowing(RestaurantShortInfo.class, "city", "street")
                .assertMaskedBy(policy);
    }

    @Test
    void aReservationIsLoggedWithTheGuestsContactDataMaskedAndTheNameVisible() {
        ReservationEmailInfo reservation = ReservationEmailInfo.builder().id(7L).restaurantInfo("Kraków ul. Długa")
                .tableIds(List.of(3L)).name("Jan").surname("Kowalski").email("jan@example.com").phoneNr("600700800")
                .fromHour(LocalDateTime.of(2026, 12, 24, 18, 0)).toHour(LocalDateTime.of(2026, 12, 24, 20, 0)).build();

        assertThat(masker.mask(reservation)).contains("\"name\":\"Jan\"", "\"surname\":\"Kowalski\"", "\"email\":\"***\"",
                "\"phoneNr\":\"***\"", "\"restaurantInfo\":\"Kraków ul. Długa\"").doesNotContain("jan@example.com", "600700800");
    }

    @Test
    void anOrderIsLoggedWithTheDeliveryAddressMaskedAndTheRestaurantVisible() {
        OrderEmailInfo order = OrderEmailInfo.builder().id(12L).name("Jan").email("jan@example.com").phoneNr("600700800")
                .restaurantInfo(new RestaurantShortInfo(1L, "Kraków", "Długa"))
                .address(new Address("Wrocław", "Krótka", "5", "2", "50-001")).build();

        assertThat(masker.mask(order)).contains("\"email\":\"***\"", "\"phoneNr\":\"***\"", "\"address\":\"***\"",
                        "\"restaurantInfo\":{\"restaurantId\":1,\"city\":\"Kraków\",\"street\":\"Długa\"}")
                .doesNotContain("jan@example.com", "600700800", "Wrocław", "Krótka", "50-001");
    }

    @Test
    void aMessageToTheRestaurantIsLoggedWithTheSendersContactDataAndTextMasked() {
        MailInfo mail = new MailInfo("Jan", "jan@example.com", "600700800", "Rezerwacja", "Czy macie wolny stolik?");

        assertThat(masker.mask(mail)).contains("\"name\":\"Jan\"", "\"email\":\"***\"", "\"phoneNumber\":\"***\"")
                .doesNotContain("jan@example.com", "600700800", "Rezerwacja", "wolny stolik");
    }
}
