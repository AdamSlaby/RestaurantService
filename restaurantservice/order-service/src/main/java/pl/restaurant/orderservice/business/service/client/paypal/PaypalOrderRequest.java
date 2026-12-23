package pl.restaurant.orderservice.business.service.client.paypal;

import java.math.BigDecimal;

public record PaypalOrderRequest(String customId, String description, BigDecimal amount, String currency,
                                 String returnUrl, String cancelUrl) {
}
