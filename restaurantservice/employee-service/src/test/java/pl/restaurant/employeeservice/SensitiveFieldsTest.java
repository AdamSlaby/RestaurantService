package pl.restaurant.employeeservice;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.employeeservice.api.request.Address;
import pl.restaurant.employeeservice.api.request.Credentials;
import pl.restaurant.employeeservice.api.request.Employee;
import pl.restaurant.employeeservice.api.response.RestaurantShortInfo;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.check.SensitiveFieldsCheck;
import pl.restaurant.logging.masking.PayloadMasker;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.LocalDate;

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
        SensitiveFieldsCheck.inPackages("pl.restaurant.employeeservice.api.request", "pl.restaurant.employeeservice.api.response")
                .allowing(RestaurantShortInfo.class, "city", "street")
                .assertMaskedBy(policy);
    }

    @Test
    void anEmployeeIsLoggedWithIdentifyingDataMaskedAndTheNameVisible() {
        Employee employee = Employee.builder().restaurantId(1L).name("Jan").surname("Kowalski").workstationId(2)
                .phoneNr("600700800").pesel("06222157267").accountNr("61109010140000071219812874").salary(new BigDecimal("5200.00"))
                .active(true).employmentDate(LocalDate.of(2024, 3, 1)).address(new Address("Kraków", "Długa", "1", "2", "30-001")).build();

        assertThat(masker.mask(employee)).contains("\"name\":\"Jan\"", "\"surname\":\"Kowalski\"", "\"phoneNr\":\"***\"",
                        "\"pesel\":\"***\"", "\"accountNr\":\"***\"", "\"salary\":\"***\"", "\"address\":\"***\"")
                .doesNotContain("600700800", "06222157267", "61109010140000071219812874", "5200", "Długa", "30-001");
    }

    @Test
    void credentialsAreMasked() {
        String credentials = masker.mask(new Credentials("jkowalski", "s3cret"));

        assertThat(credentials).isEqualTo("{\"username\":\"***\",\"password\":\"***\"}");
    }
}
