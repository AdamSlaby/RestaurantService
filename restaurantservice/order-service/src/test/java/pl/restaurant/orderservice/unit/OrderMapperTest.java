package pl.restaurant.orderservice.unit;

import org.instancio.Instancio;
import org.instancio.settings.Keys;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import pl.restaurant.language.Language;
import pl.restaurant.orderservice.api.mapper.OnlineOrderMapper;
import pl.restaurant.orderservice.api.mapper.OrderMapper;
import pl.restaurant.orderservice.api.mapper.RestaurantOrderMapper;
import pl.restaurant.orderservice.api.request.OnlineOrder;
import pl.restaurant.orderservice.api.request.Order;
import pl.restaurant.orderservice.api.request.RestaurantOrder;
import pl.restaurant.orderservice.api.response.OrderInfo;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderMealEntity;
import pl.restaurant.orderservice.data.entity.OrderMealId;
import pl.restaurant.orderservice.data.entity.PaymentMethod;
import pl.restaurant.orderservice.data.entity.RestaurantOrderEntity;
import pl.restaurant.orderservice.data.entity.RestaurantOrderMealEntity;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertNotNull;

public class OrderMapperTest {
    private long seed;

    @Test
    public void mapDataToObjectSuccessOnlineOrder() {
        //given
        OnlineOrderMealEntity onlineOrderMealEntity = random(OnlineOrderMealEntity.class);
        //when
        OrderInfo orderInfo = OrderMapper.mapDataToObject(onlineOrderMealEntity);
        //then
        assertNotNull(orderInfo);
        assertThat(orderInfo.getDishId()).isEqualTo(onlineOrderMealEntity.getId().getMealId());
        assertThat(orderInfo.getName()).isEqualTo(onlineOrderMealEntity.getMealName());
        assertThat(orderInfo.getAmount()).isEqualTo(onlineOrderMealEntity.getQuantity());
        assertThat(orderInfo.getPrice().compareTo(onlineOrderMealEntity.getPrice())).isEqualTo(0);
    }

    @Test
    public void mapDataToObjectSuccessRestaurantOrder() {
        //given
        RestaurantOrderMealEntity restaurantOrderMealEntity = random(RestaurantOrderMealEntity.class);
        //when
        OrderInfo orderInfo = OrderMapper.mapDataToObject(restaurantOrderMealEntity);
        //then
        assertNotNull(orderInfo);
        assertThat(orderInfo.getDishId()).isEqualTo(restaurantOrderMealEntity.getId().getMealId());
        assertThat(orderInfo.getName()).isEqualTo(restaurantOrderMealEntity.getMealName());
        assertThat(orderInfo.getAmount()).isEqualTo(restaurantOrderMealEntity.getQuantity());
        assertThat(orderInfo.getPrice().compareTo(restaurantOrderMealEntity.getPrice())).isEqualTo(0);
    }

    @Test
    public void mapDataToOrderKeepsTheDishForRollback() {
        //given
        OnlineOrderMealEntity meal = OnlineOrderMealEntity.builder()
                .id(new OrderMealId(1L, 7))
                .mealName("Pierogi")
                .price(new BigDecimal("40.00"))
                .quantity(2)
                .build();
        //when
        Order order = OnlineOrderMapper.mapDataToOrder(meal);
        //then
        assertThat(order.getDishId()).isEqualTo(7);
        assertThat(order.getName()).isEqualTo("Pierogi");
        assertThat(order.getAmount()).isEqualTo(2);
        assertThat(order.getPrice()).isEqualByComparingTo("40.00");
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            Validator validator = factory.getValidator();
            assertThat(validator.validate(order)).isEmpty();
        }
    }

    private <T> T random(Class<T> type) {
        return Instancio.of(type)
                .withSetting(Keys.STRING_MIN_LENGTH, 3).withSetting(Keys.STRING_MAX_LENGTH, 3)
                .withSetting(Keys.COLLECTION_MIN_SIZE, 1).withSetting(Keys.COLLECTION_MAX_SIZE, 1)
                .withSeed(seed++)
                .create();
    }

    @Test
    public void aNewOnlineOrderPaidOnlineIsStampedWithTheMomentAndGetsTheConfiguredPaymentDeadline() {
        //given
        Instant now = Instant.parse("2026-10-25T00:45:00Z");
        OnlineOrder order = new OnlineOrder();
        order.setPaymentMethod(PaymentMethod.PAYU);
        //when
        OnlineOrderEntity entity = OnlineOrderMapper.mapObjectToData(order, BigDecimal.TEN, null, now, Duration.ofMinutes(15), Language.PL);
        //then
        assertThat(entity.getOrderDate()).isEqualTo(now);
        assertThat(entity.getTimeToPaid()).isEqualTo(Instant.parse("2026-10-25T01:00:00Z"));
        assertThat(entity.isPaid()).isFalse();
    }

    @Test
    public void aNewOnlineOrderPaidInCashHasNoPaymentDeadline() {
        //given
        Instant now = Instant.parse("2026-12-18T17:30:00Z");
        OnlineOrder order = new OnlineOrder();
        order.setPaymentMethod(PaymentMethod.CASH);
        //when
        OnlineOrderEntity entity = OnlineOrderMapper.mapObjectToData(order, BigDecimal.TEN, null, now, Duration.ofMinutes(15), Language.PL);
        //then
        assertThat(entity.getOrderDate()).isEqualTo(now);
        assertThat(entity.getTimeToPaid()).isNull();
        assertThat(entity.isPaid()).isTrue();
    }

    @Test
    public void aNewRestaurantOrderIsStampedWithTheMoment() {
        //given
        Instant now = Instant.parse("2026-12-18T17:30:00Z");
        //when
        RestaurantOrderEntity entity = RestaurantOrderMapper.mapObjectToData(
                RestaurantOrder.builder().restaurantId(1L).tableId(2L).price(BigDecimal.TEN).build(), now);
        //then
        assertThat(entity.getOrderDate()).isEqualTo(now);
        assertThat(entity.getDeliveryDate()).isNull();
    }
}
