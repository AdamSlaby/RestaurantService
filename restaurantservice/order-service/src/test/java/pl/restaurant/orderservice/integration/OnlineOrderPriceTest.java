package pl.restaurant.orderservice.integration;

import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.orderservice.api.request.Address;
import pl.restaurant.orderservice.api.request.OnlineOrder;
import pl.restaurant.orderservice.api.request.Order;
import pl.restaurant.orderservice.api.response.DeliveryTerms;
import pl.restaurant.orderservice.business.exception.InvalidOrderException;
import pl.restaurant.orderservice.business.service.client.MenuServiceClient;
import pl.restaurant.orderservice.business.service.client.RestaurantServiceClient;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakClient;
import pl.restaurant.orderservice.business.service.order.OnlineOrderServiceImpl;
import pl.restaurant.orderservice.data.entity.PaymentMethod;
import pl.restaurant.orderservice.data.repository.OnlineOrderRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class OnlineOrderPriceTest extends PostgresTest {
    @Autowired
    private OnlineOrderServiceImpl onlineOrderService;

    @Autowired
    private OnlineOrderRepo orderRepo;

    @Autowired
    private Validator validator;

    @MockitoBean
    private RabbitTemplate rabbitTemplate;

    @MockitoBean
    private RestaurantServiceClient restaurantClient;

    @MockitoBean
    private MenuServiceClient menuClient;

    @MockitoBean
    private KeycloakClient keycloakClient;

    @BeforeEach
    void aRestaurantDeliveringFrom30ZlForAFeeOf5Zl() {
        when(restaurantClient.isRestaurantExist(1L)).thenReturn(true);
        when(restaurantClient.getDeliveryTerms(1L))
                .thenReturn(new DeliveryTerms(new BigDecimal("5.00"), new BigDecimal("30.00")));
        when(keycloakClient.accessToken()).thenReturn("access");
    }

    @Test
    void anOrderReachingTheMinimumWithTheFeeIsSavedAtThatPrice() {
        Long orderId = onlineOrderService.reserveOrder(order("12.00", "13.00")).orderId();

        assertThat(orderRepo.findById(orderId).orElseThrow().getPrice()).isEqualByComparingTo("30.00");
    }

    @Test
    void anOrderBelowTheMinimumIsRefusedBeforeItsDishesAreTakenFromTheStock() {
        assertThatThrownBy(() -> onlineOrderService.reserveOrder(order("12.00", "12.99")))
                .isInstanceOf(InvalidOrderException.class)
                .hasMessage("errors.order.belowMinimum");

        verifyNoInteractions(menuClient);
    }

    @Test
    void anOrderWithoutDishesIsInvalid() {
        assertThat(validator.validate(order()))
                .extracting(violation -> violation.getPropertyPath() + ": " + violation.getMessage())
                .containsExactly("orders: errors.dish.required");
    }

    private static OnlineOrder order(String... prices) {
        OnlineOrder order = new OnlineOrder();
        order.setRestaurantId(1L);
        order.setName("Jan");
        order.setSurname("Kowalski");
        order.setEmail("jan@example.com");
        order.setPhoneNr("600700800");
        order.setAddress(new Address("Wroclaw", "Krotka", "5", "2", "50-001"));
        order.setPaymentMethod(PaymentMethod.PAYU);
        order.setOrders(List.of(prices).stream()
                .map(price -> new Order(23, "Pomidorowa", 1, new BigDecimal(price)))
                .toList());
        return order;
    }
}
