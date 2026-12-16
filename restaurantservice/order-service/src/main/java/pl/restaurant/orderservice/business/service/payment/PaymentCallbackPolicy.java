package pl.restaurant.orderservice.business.service.payment;

public interface PaymentCallbackPolicy {
    String paypalSuccessUrl(String serviceUrl, Long orderId);

    String paypalCancelUrl(String serviceUrl, Long orderId);
}
