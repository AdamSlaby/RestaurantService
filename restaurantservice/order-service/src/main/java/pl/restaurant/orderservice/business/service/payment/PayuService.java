package pl.restaurant.orderservice.business.service.payment;

public interface PayuService {
    String createPayment(Long orderId, String customerIp);

    void handleNotification(byte[] body, String signatureHeader, Long orderId);
}
