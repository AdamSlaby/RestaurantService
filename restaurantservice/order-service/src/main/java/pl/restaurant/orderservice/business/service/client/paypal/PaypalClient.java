package pl.restaurant.orderservice.business.service.client.paypal;

public interface PaypalClient {
    PaypalOrder createOrder(PaypalOrderRequest request);

    boolean captureOrder(String paypalOrderId);
}
