package pl.restaurant.orderservice.business.service.client.payu;

import pl.restaurant.orderservice.api.response.payu.Payload;

public interface PayuClient {
    String createOrder(Payload payload);
}
