package pl.restaurant.orderservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.orderservice.business.service.client.MenuServiceClient;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakClient;
import pl.restaurant.orderservice.business.service.order.OnlineOrderServiceImpl;
import pl.restaurant.orderservice.config.MutableClock;
import pl.restaurant.orderservice.data.entity.AddressEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderMealEntity;
import pl.restaurant.orderservice.data.entity.OrderMealId;
import pl.restaurant.orderservice.data.entity.PaymentMethod;
import pl.restaurant.orderservice.data.repository.OnlineOrderMealRepo;
import pl.restaurant.orderservice.data.repository.OnlineOrderRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashSet;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@SpringBootTest(properties = "app.payment.terms.unpaid-check-window=3h")
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(OrderTimesTest.ClockConfiguration.class)
class UnpaidOrderWindowTest extends PostgresTest {
    @Autowired
    private MutableClock clock;

    @Autowired
    private OnlineOrderServiceImpl onlineOrderService;

    @Autowired
    private OnlineOrderRepo onlineOrderRepo;

    @Autowired
    private OnlineOrderMealRepo onlineOrderMealRepo;

    @MockitoBean
    private MenuServiceClient menuClient;

    @MockitoBean
    private KeycloakClient keycloakClient;

    @AfterEach
    void clear() {
        onlineOrderMealRepo.deleteAll();
        onlineOrderRepo.deleteAll();
    }

    @Test
    void anUnpaidOrderOlderThanAnHourIsRolledBackWhenTheConfiguredWindowStillCoversIt() {
        when(keycloakClient.accessToken()).thenReturn("access");
        OnlineOrderEntity order = onlineOrderRepo.save(OnlineOrderEntity.builder().restaurantId(1L).name("Anna")
                .surname("Nowak").email("anna@example.test").phoneNr("123456789")
                .orderDate(Instant.parse("2026-12-18T10:00:00Z")).timeToPaid(Instant.parse("2026-12-18T10:30:00Z"))
                .isPaid(false).paymentMethod(PaymentMethod.PAYU).price(new BigDecimal("20.00")).meals(new HashSet<>())
                .address(AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3").postcode("30-001").build())
                .build());
        onlineOrderMealRepo.save(OnlineOrderMealEntity.builder().id(new OrderMealId(order.getOrderId(), 1)).order(order)
                .mealName("Pomidorowa").price(new BigDecimal("20.00")).quantity(1).build());

        clock.set(Instant.parse("2026-12-18T12:00:00Z"));
        onlineOrderService.checkIfOrderWasPaid();

        assertThat(onlineOrderRepo.findById(order.getOrderId())).isEmpty();
    }
}
