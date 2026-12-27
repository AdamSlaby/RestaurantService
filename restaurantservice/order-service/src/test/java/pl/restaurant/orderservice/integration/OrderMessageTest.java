package pl.restaurant.orderservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.language.Language;
import pl.restaurant.orderservice.api.request.Address;
import pl.restaurant.orderservice.api.request.OnlineOrder;
import pl.restaurant.orderservice.api.request.Order;
import pl.restaurant.orderservice.api.response.DeliveryTerms;
import pl.restaurant.orderservice.api.response.OrderEmailInfo;
import pl.restaurant.orderservice.api.response.RestaurantShortInfo;
import pl.restaurant.orderservice.business.service.client.MenuServiceClient;
import pl.restaurant.orderservice.business.service.client.RestaurantServiceClient;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakClient;
import pl.restaurant.orderservice.business.service.order.OnlineOrderServiceImpl;
import pl.restaurant.orderservice.data.entity.PaymentMethod;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SpringBootTest(properties = "app.messaging.order-queue=orders-test")
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class OrderMessageTest extends PostgresTest {
    @Autowired
    private OnlineOrderServiceImpl onlineOrderService;

    @MockitoBean
    private RabbitTemplate rabbitTemplate;

    @MockitoBean
    private RestaurantServiceClient restaurantClient;

    @MockitoBean
    private MenuServiceClient menuClient;

    @MockitoBean
    private KeycloakClient keycloakClient;

    @AfterEach
    void forgetTheRequest() {
        LocaleContextHolder.resetLocaleContext();
    }

    @Test
    void aCashOrderAndAPaymentConfirmedLaterArePublishedInTheLanguageOfTheOrder() {
        when(restaurantClient.isRestaurantExist(1L)).thenReturn(true);
        when(restaurantClient.getDeliveryTerms(1L)).thenReturn(new DeliveryTerms(new BigDecimal("5.00"), BigDecimal.ZERO));
        when(restaurantClient.getRestaurantShortInfo(anyLong())).thenReturn(new RestaurantShortInfo(1L, "Kielce", "Warszawska"));
        when(keycloakClient.accessToken()).thenReturn("access");
        when(menuClient.validateOrders(eq(1L), anyList(), anyString())).thenReturn(null);

        LocaleContextHolder.setLocale(Language.EN.locale());
        Long orderId = onlineOrderService.reserveOrder(order()).orderId();
        LocaleContextHolder.resetLocaleContext();
        onlineOrderService.changePaymentStatus(orderId);

        verify(rabbitTemplate, times(2)).convertAndSend(eq("orders-test"), (Object) argThat((OrderEmailInfo message) -> message.getLanguage() == Language.EN));
    }

    private static OnlineOrder order() {
        OnlineOrder order = new OnlineOrder();
        order.setRestaurantId(1L);
        order.setName("Jan");
        order.setSurname("Kowalski");
        order.setEmail("jan@example.com");
        order.setPhoneNr("600700800");
        order.setAddress(new Address("Wroclaw", "Krotka", "5", "2", "50-001"));
        order.setPaymentMethod(PaymentMethod.CASH);
        order.setOrders(List.of(new Order(23, "Pomidorowa", 1, new BigDecimal("12.00"))));
        return order;
    }
}
