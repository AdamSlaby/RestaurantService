package pl.restaurant.supplyservice;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.testdatabase.PostgresTest;

@SpringBootTest
@ActiveProfiles("test")
class SupplyServiceApplicationTests extends PostgresTest {

    @Test
    void contextLoads() {
    }

}
