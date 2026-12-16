package pl.restaurant.orderservice.business.service.payment;

public interface PaymentCallbackPolicy {
    String paypalSuccessUrl(String serviceUrl, Long orderId, String key);

    String paypalCancelUrl(String serviceUrl, Long orderId, String key);

    String payuNotifyUrl(String serviceUrl, Long orderId);
}
