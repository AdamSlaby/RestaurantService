package pl.restaurant.orderservice.api.request;

import jakarta.validation.constraints.NotBlank;

public record PaymentStart(@NotBlank(message = "errors.payment.secretRequired") String secret) {
}
