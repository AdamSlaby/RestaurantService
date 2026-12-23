package pl.restaurant.orderservice.unit;

import pl.restaurant.orderservice.business.service.client.payu.PayuPolicy;

record TestPayuPolicy(String apiUrl, String tokenPath, String ordersPath, String posId, String clientId,
                      String clientSecret, String secondKey) implements PayuPolicy {

    static TestPayuPolicy withSecondKey(String secondKey) {
        return new TestPayuPolicy("https://secure.snd.payu.com", "/pl/standard/user/oauth/authorize",
                "/api/v2_1/orders", "pos-1", "client-1", "secret-1", secondKey);
    }

    TestPayuPolicy withApiUrl(String apiUrl) {
        return new TestPayuPolicy(apiUrl, tokenPath, ordersPath, posId, clientId, clientSecret, secondKey);
    }
}
