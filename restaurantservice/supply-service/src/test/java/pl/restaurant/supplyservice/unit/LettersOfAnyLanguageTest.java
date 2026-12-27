package pl.restaurant.supplyservice.unit;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import pl.restaurant.supplyservice.api.request.Address;

import static org.assertj.core.api.Assertions.assertThat;

class LettersOfAnyLanguageTest {
    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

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
