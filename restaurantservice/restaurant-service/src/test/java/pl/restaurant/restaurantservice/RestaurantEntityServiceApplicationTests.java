package pl.restaurant.restaurantservice;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.testdatabase.PostgresTest;

@SpringBootTest
@ActiveProfiles("test")
class RestaurantEntityServiceApplicationTests extends PostgresTest {

    @Test
    void contextLoads() {
    }

}
