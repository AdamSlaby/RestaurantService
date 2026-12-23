package pl.restaurant.logging.masking;

import org.junit.jupiter.api.Test;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.Sensitive;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class PayloadMaskerTest {
    private final PayloadMasker masker = new PayloadMasker(policy(Set.of("pesel", "password", "access_token"), 200));

    record Customer(String name, @Sensitive String email, String pesel, Address address, Instant orderedAt) {
    }

    record Address(@Sensitive String street, String city) {
    }

    static class Employee {
        private final String surname = "Kowalski";
        @Sensitive
        private final String phoneNr = "600 600 600";

        public String getSurname() {
            return surname;
        }

        public String getPhoneNr() {
            return phoneNr;
        }
    }

    @Test
    void anObjectIsLoggedWithListedAndAnnotatedFieldsMaskedAndTheRestVisible() {
        String json = masker.mask(new Customer("Jan", "jan@example.com", "06222157267",
                new Address("Długa 2", "Kraków"), Instant.parse("2026-12-21T10:15:30Z")));

        assertThat(json).isEqualTo("{\"name\":\"Jan\",\"email\":\"***\",\"pesel\":\"***\","
                + "\"address\":{\"street\":\"***\",\"city\":\"Kraków\"},\"orderedAt\":\"2026-12-21T10:15:30Z\"}");
    }

    @Test
    void anAnnotationOnAFieldMasksThePropertyReadThroughItsGetter() {
        assertThat(masker.mask(new Employee())).isEqualTo("{\"surname\":\"Kowalski\",\"phoneNr\":\"***\"}");
    }

    @Test
    void aMapIsMaskedByKeyAtEveryDepth() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("grant_type", List.of("password"));
        body.put("password", List.of("s3cret"));
        body.put("customer", Map.of("pesel", "06222157267"));

        assertThat(masker.mask(body))
                .isEqualTo("{\"grant_type\":[\"password\"],\"password\":\"***\",\"customer\":{\"pesel\":\"***\"}}");
    }

    @Test
    void aMissingValueStaysNullInsteadOfLookingMasked() {
        assertThat(masker.mask(new Customer("Jan", null, null, null, null)))
                .isEqualTo("{\"name\":\"Jan\",\"email\":null,\"pesel\":null,\"address\":null,\"orderedAt\":null}");
        assertThat(masker.mask(null)).isEqualTo("null");
    }

    @Test
    void jsonTextIsMaskedByFieldNameAtEveryDepth() {
        assertThat(masker.maskJson("{\"orders\":[{\"pesel\":\"1\",\"meal\":\"Zupa\"}],\"access_token\":\"abc\",\"password\":null}"))
                .isEqualTo("{\"orders\":[{\"pesel\":\"***\",\"meal\":\"Zupa\"}],\"access_token\":\"***\",\"password\":null}");
        assertThat(masker.maskJson("not json at all")).isEqualTo("[15 characters, not JSON]");
    }

    @Test
    void aFormBodyIsMaskedByKey() {
        assertThat(masker.maskForm("grant_type=password&username=admin&password=s%26cret&client_id=order-service"))
                .isEqualTo("grant_type=password&username=admin&password=***&client_id=order-service");
    }

    @Test
    void aBodyIsMaskedByItsContentTypeAndOtherTypesAreOnlyDescribed() {
        assertThat(masker.maskBody("{\"pesel\":\"1\"}".getBytes(), "application/json;charset=UTF-8"))
                .isEqualTo("{\"pesel\":\"***\"}");
        assertThat(masker.maskBody("password=x".getBytes(), "application/x-www-form-urlencoded"))
                .isEqualTo("password=***");
        assertThat(masker.maskBody("Jan Kowalski".getBytes(), "text/plain")).isEqualTo("[12 bytes text/plain]");
        assertThat(masker.maskBody(new byte[3], null)).isEqualTo("[3 bytes]");
        assertThat(masker.maskBody(new byte[0], "application/json")).isEmpty();
    }

    @Test
    void aLongPayloadIsCutAtTheLimitWithItsFullLength() {
        PayloadMasker shortLimit = new PayloadMasker(policy(Set.of("pesel"), 10));

        assertThat(shortLimit.mask(List.of("abcdefgh", "ijk"))).isEqualTo("[\"abcdefgh...[18 characters]");
    }

    static PayloadLoggingPolicy policy(Set<String> fields, int maxLength) {
        return new PayloadLoggingPolicy() {
            @Override
            public Set<String> fieldsToMask() {
                return fields;
            }

            @Override
            public int payloadMaxLength() {
                return maxLength;
            }

            @Override
            public boolean responsePayloads() {
                return false;
            }
        };
    }
}
