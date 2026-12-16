package pl.restaurant.orderservice.business.service.client.payu;

public interface PayuPolicy {
    String apiUrl();

    String tokenPath();

    String ordersPath();

    String posId();

    String clientId();

    String clientSecret();

    String secondKey();
}
