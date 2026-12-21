package pl.restaurant.logging.check;

import org.junit.jupiter.api.Test;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.check.builder.Guest;
import pl.restaurant.logging.check.sample.Customer;
import pl.restaurant.logging.check.sample.Reservation;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.assertThatNoException;

class SensitiveFieldsCheckTest {
    private static final PayloadLoggingPolicy POLICY = new PayloadLoggingPolicy() {
        @Override
        public Set<String> fieldsToMask() {
            return Set.of("buyerNip", "userName");
        }

        @Override
        public int payloadMaxLength() {
            return 100;
        }

        @Override
        public boolean responsePayloads() {
            return false;
        }
    };

    @Test
    void theCheckNamesEveryPersonalLookingFieldThatIsNeitherMaskedNorAllowed() {
        assertThatThrownBy(() -> SensitiveFieldsCheck.inPackages("pl.restaurant.logging.check.sample").assertMaskedBy(POLICY))
                .isInstanceOf(AssertionError.class)
                .hasMessage("Fields that look personal but are neither masked nor allowed: ["
                        + Customer.class.getName() + ".customerIp, " + Customer.class.getName() + ".houseNr, "
                        + Customer.class.getName() + ".phoneNr, " + Reservation.class.getName() + ".restaurantEmail]");
    }

    @Test
    void allowedFieldsPass() {
        assertThatNoException().isThrownBy(() -> SensitiveFieldsCheck.inPackages("pl.restaurant.logging.check.sample")
                .allowing(Customer.class, "customerIp", "houseNr", "phoneNr")
                .allowing(Reservation.class, "restaurantEmail")
                .assertMaskedBy(POLICY));
    }

    @Test
    void namesAndOtherWordsThatOnlyContainAFragmentAreNotPersonal() {
        assertThat(SensitiveFieldsCheck.looksPersonal("name")).isFalse();
        assertThat(SensitiveFieldsCheck.looksPersonal("surname")).isFalse();
        assertThat(SensitiveFieldsCheck.looksPersonal("mealName")).isFalse();
        assertThat(SensitiveFieldsCheck.looksPersonal("description")).isFalse();
        assertThat(SensitiveFieldsCheck.looksPersonal("shipping")).isFalse();
        assertThat(SensitiveFieldsCheck.looksPersonal("customerIp")).isTrue();
        assertThat(SensitiveFieldsCheck.looksPersonal("buyerNip")).isTrue();
        assertThat(SensitiveFieldsCheck.looksPersonal("houseNr")).isTrue();
        assertThat(SensitiveFieldsCheck.looksPersonal("userName")).isTrue();
        assertThat(SensitiveFieldsCheck.looksPersonal("access_token")).isTrue();
        assertThat(SensitiveFieldsCheck.looksPersonal("emailId")).isTrue();
    }

    @Test
    void aBuilderThatATypeReturnsIsSkippedButAnyOtherNestedTypeIsChecked() {
        assertThatThrownBy(() -> SensitiveFieldsCheck.inPackages("pl.restaurant.logging.check.builder").assertMaskedBy(POLICY))
                .isInstanceOf(AssertionError.class)
                .hasMessage("Fields that look personal but are neither masked nor allowed: [" + Guest.Contact.class.getName() + ".phoneNr]");
    }

    @Test
    void aPackageWithoutTypesFailsInsteadOfPassingSilently() {
        assertThatThrownBy(() -> SensitiveFieldsCheck.inPackages("pl.restaurant.logging.nothing").assertMaskedBy(POLICY))
                .isInstanceOf(AssertionError.class).hasMessageContaining("No types found");
    }
}
