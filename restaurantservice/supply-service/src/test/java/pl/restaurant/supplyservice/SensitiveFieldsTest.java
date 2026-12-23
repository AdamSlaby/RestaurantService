package pl.restaurant.supplyservice;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.check.SensitiveFieldsCheck;
import pl.restaurant.logging.masking.PayloadMasker;
import pl.restaurant.supplyservice.api.request.Address;
import pl.restaurant.supplyservice.api.request.Invoice;
import pl.restaurant.supplyservice.api.response.InvoiceView;
import pl.restaurant.supplyservice.api.response.RestaurantShortInfo;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.LocalDate;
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
        SensitiveFieldsCheck.inPackages("pl.restaurant.supplyservice.api.request", "pl.restaurant.supplyservice.api.response")
                .allowing(Address.class, "city", "street", "houseNr", "flatNr", "postcode")
                .allowing(Invoice.class, "sellerAddress", "sellerNip")
                .allowing(InvoiceView.class, "sellerAddress", "sellerNip")
                .allowing(RestaurantShortInfo.class, "city", "street")
                .assertMaskedBy(policy);
    }

    @Test
    void anInvoiceIsLoggedWithTheBuyersAddressAndNipMaskedAndTheSellerVisible() {
        Invoice invoice = new Invoice("FV/1/2026", 1L, LocalDate.of(2026, 12, 21), "Hurtownia Smak", "Jan Kowalski",
                new Address("Kraków", "Hurtowa", "5", null, "30-002"), new Address("Wrocław", "Krótka", "5", "2", "50-001"),
                "6762460101", "1234563218", LocalDate.of(2026, 12, 21), new BigDecimal("100.00"), List.of());

        assertThat(masker.mask(invoice)).contains("\"sellerName\":\"Hurtownia Smak\"", "\"buyerName\":\"Jan Kowalski\"",
                        "\"sellerAddress\":{\"city\":\"Kraków\",\"street\":\"Hurtowa\"", "\"sellerNip\":\"6762460101\"",
                        "\"buyerAddress\":\"***\"", "\"buyerNip\":\"***\"")
                .doesNotContain("Wrocław", "Krótka", "50-001", "1234563218");
    }
}
