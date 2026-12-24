package pl.restaurant.restaurantservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import pl.restaurant.restaurantservice.business.exception.RestaurantNotFoundException;
import pl.restaurant.restaurantservice.business.service.RestaurantService;
import pl.restaurant.restaurantservice.data.entity.AddressEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class DeliveryTermsTest extends PostgresTest {
    @Autowired
    private RestaurantService restaurantService;

    @Autowired
    private RestaurantRepo restaurantRepo;

    @Test
    void theTermsAreTheRestaurantsOwnFeeAndMinimum() {
        Long id = restaurantRepo.save(RestaurantEntity.builder()
                .email("kontakt@example.test").phoneNr("123456789")
                .deliveryFee(new BigDecimal("7.50")).minimalDeliveryPrice(new BigDecimal("40.00"))
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3")
                        .postcode("30-001").build())
                .build()).getRestaurantId();

        var terms = restaurantService.getDeliveryTerms(id);

        assertThat(terms.deliveryFee()).isEqualByComparingTo("7.50");
        assertThat(terms.minimalDeliveryPrice()).isEqualByComparingTo("40.00");
    }

    @Test
    void anUnknownRestaurantHasNoTerms() {
        assertThatThrownBy(() -> restaurantService.getDeliveryTerms(-1L))
                .isInstanceOf(RestaurantNotFoundException.class);
    }
}
