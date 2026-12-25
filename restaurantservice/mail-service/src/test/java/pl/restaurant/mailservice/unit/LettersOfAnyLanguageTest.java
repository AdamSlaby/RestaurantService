package pl.restaurant.mailservice.unit;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import pl.restaurant.mailservice.api.request.MailInfo;

import static org.assertj.core.api.Assertions.assertThat;

class LettersOfAnyLanguageTest {
    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @ParameterizedTest
    @ValueSource(strings = {"Łucja", "Zoë", "José", "Анна", "Νίκος", "Zoe\u0308"})
    void aNameMayUseLettersOfAnyLanguage(String value) {
        assertThat(validator.validateValue(MailInfo.class, "name", value)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"A", "J4n", "Jan!", "Jan  Paweł"})
    void aNameMayHoldNothingButJoinedWordsOfLetters(String value) {
        assertThat(validator.validateValue(MailInfo.class, "name", value)).isNotEmpty();
    }
}
