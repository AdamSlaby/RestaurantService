package pl.restaurant.orderservice.business.service.client.paypal;

public interface PaypalPolicy {
    String apiUrl();

    String clientId();

    String clientSecret();

    String tokenPath();

    String ordersPath();

    String capturePath();
}
