package pl.restaurant.orderservice.api.mapper;

import lombok.experimental.UtilityClass;
import pl.restaurant.orderservice.api.response.payu.Payload;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.stream.Collectors;

@UtilityClass
public class PayuMapper {

    public static Payload mapOrderToPayload(OnlineOrderEntity order, String notifyUrl, String continueUrl,
                                            String orderDescription, String customerIp, String currency) {
        return Payload.builder()
                .notifyUrl(notifyUrl)
                .customerIp(customerIp)
                .continueUrl(continueUrl)
                .description(orderDescription)
                .currencyCode(currency)
                .totalAmount(order.getPrice().multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.UNNECESSARY).toString())
                .products(order.getMeals().stream()
                        .map(ProductMapper::mapDataToProduct)
                        .collect(Collectors.toList()))
                .build();
    }
}
