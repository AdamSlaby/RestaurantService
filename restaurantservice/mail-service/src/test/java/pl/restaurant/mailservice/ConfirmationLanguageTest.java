package pl.restaurant.mailservice;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;
import pl.restaurant.mailservice.business.service.Confirmation;
import pl.restaurant.mailservice.business.service.ConfirmationContent;
import tools.jackson.databind.json.JsonMapper;

import java.util.Locale;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_CLASS)
class ConfirmationLanguageTest {
    private final Locale systemLocale = Locale.getDefault();

    @Autowired
    private ConfirmationContent content;

    @Autowired
    private JsonMapper jsonMapper;

    @BeforeEach
    void aServerInEnglish() {
        Locale.setDefault(Locale.ENGLISH);
    }

    @AfterEach
    void restoreTheLocale() {
        Locale.setDefault(systemLocale);
    }

    @ParameterizedTest(name = "a message with {0} is answered with {1}")
    @CsvSource(delimiter = '|', value = {
            "\"language\": \"EN\", | Hello",
            "\"language\": \"PL\", | Hej",
            "\"language\": null,     | Hej",
            "''                    | Hej"
    })
    void theMailFollowsTheMessageAndNotTheServer(String language, String greeting) {
        ReservationEmailInfo reservation = jsonMapper.readValue("""
                {%s "id": 7, "restaurantInfo": "Kraków ul. Długa", "tableIds": [3], "name": "Jan", "surname": "Kowalski",
                 "email": "jan@example.com", "phoneNr": "600700800", "fromHour": "2026-12-24T18:00:00",
                 "toHour": "2026-12-24T20:00:00"}""".formatted(language), ReservationEmailInfo.class);

        Confirmation confirmation = content.ofReservation(reservation);

        assertThat(confirmation.content()).contains(greeting).doesNotContain("??");
    }
}
