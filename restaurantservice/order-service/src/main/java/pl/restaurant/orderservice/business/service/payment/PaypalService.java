package pl.restaurant.orderservice.business.service.payment;

public interface PaypalService {
    String createPayment(Long orderId);

    boolean capturePayment(Long orderId);
}
