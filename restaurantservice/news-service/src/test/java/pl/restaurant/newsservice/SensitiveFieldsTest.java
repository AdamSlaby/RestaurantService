package pl.restaurant.newsservice;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.check.SensitiveFieldsCheck;
import pl.restaurant.testdatabase.PostgresTest;

@SpringBootTest
@ActiveProfiles("test")
class SensitiveFieldsTest extends PostgresTest {
    @Autowired
    private PayloadLoggingPolicy policy;

    @Test
    void everyFieldOfALoggedTypeThatLooksPersonalIsMaskedOrAllowed() {
        SensitiveFieldsCheck.inPackages("pl.restaurant.newsservice.api.request", "pl.restaurant.newsservice.api.response")
                .assertMaskedBy(policy);
    }
}
