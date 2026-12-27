package pl.restaurant.orderservice.business.service.payment;

public interface PaypalService {
    String createPayment(Long orderId, String secret);

    void completePayment(Long orderId, String key);

    void cancelPayment(Long orderId, String key);
}
