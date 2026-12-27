package pl.restaurant.orderservice.unit;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import pl.restaurant.orderservice.api.request.OnlineOrder;

import static org.assertj.core.api.Assertions.assertThat;

class OnlineOrderNameTest {
    private static final Validator VALIDATOR = Validation.buildDefaultValidatorFactory().getValidator();

    @ParameterizedTest
    @ValueSource(strings = {"Jo", "Łucja", "Anna-Maria", "Anna Maria", "O'Brien", "O’Brien", "van der Berg", "Анна"})
    void aNameOfLettersJoinedByHyphensApostrophesOrSpacesIsAccepted(String name) {
        assertThat(isValid(name)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"J", "J4n", "Jan!", "Nowak-", "-Nowak", "Anna--Maria", "Jan ", "Abcdefghijklmnopqr-Abcdefghijklmno"})
    void anythingElseOrANameLongerThanItsColumnIsRefused(String name) {
        assertThat(isValid(name)).isFalse();
    }

    private static boolean isValid(String name) {
        return VALIDATOR.validateValue(OnlineOrder.class, "name", name).isEmpty()
                && VALIDATOR.validateValue(OnlineOrder.class, "surname", name).isEmpty();
    }
}
