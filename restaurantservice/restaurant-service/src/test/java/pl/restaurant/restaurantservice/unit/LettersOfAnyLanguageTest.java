package pl.restaurant.restaurantservice.unit;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import pl.restaurant.restaurantservice.api.request.Address;
import pl.restaurant.restaurantservice.api.request.Reservation;

import static org.assertj.core.api.Assertions.assertThat;

class LettersOfAnyLanguageTest {
    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @ParameterizedTest
    @ValueSource(strings = {"Łucja", "Zoë", "José", "Анна", "Νίκος", "Zoe\u0308"})
    void aNameMayUseLettersOfAnyLanguage(String value) {
        assertThat(validator.validateValue(Reservation.class, "name", value)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"A", "J4n", "Jan!", "Jan  Paweł"})
    void aNameMayHoldNothingButJoinedWordsOfLetters(String value) {
        assertThat(validator.validateValue(Reservation.class, "name", value)).isNotEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"Müller", "Nowak-Müller", "Іваненко", "Şahin"})
    void aSurnameMayUseLettersOfAnyLanguage(String value) {
        assertThat(validator.validateValue(Reservation.class, "surname", value)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"Nowak-", "Now4k", "Nowak--Kos"})
    void aSurnameMayHoldNothingButJoinedWordsOfLetters(String value) {
        assertThat(validator.validateValue(Reservation.class, "surname", value)).isNotEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"Łódź", "Köln", "Київ"})
    void aCityMayUseLettersOfAnyLanguage(String value) {
        assertThat(validator.validateValue(Address.class, "city", value)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"Nowy Sącz", "Bielsko-Biała", "Kędzierzyn-Koźle", "St. Gallen", "L'Aquila"})
    void aCityMayHaveSeveralWords(String value) {
        assertThat(validator.validateValue(Address.class, "city", value)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"Ay", "Kr4ków", "Kraków ", "Bielsko--Biała", "Kraków!", "Nowy  Sącz"})
    void aCityMayHoldNoOtherSigns(String value) {
        assertThat(validator.validateValue(Address.class, "city", value)).isNotEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"Długa", "10 Lutego", "Św. Jana", "Hauptstraße", "Al. 3-go Maja", "Rue de l'Église"})
    void aStreetMayUseLettersOfAnyLanguageAndEveryDigit(String value) {
        assertThat(validator.validateValue(Address.class, "street", value)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"Długa!", "Długa & Krótka", "Długa (boczna)", "Długa, 5", "Długa/5"})
    void aStreetMayHoldNoOtherSigns(String value) {
        assertThat(validator.validateValue(Address.class, "street", value)).isNotEmpty();
    }
}
