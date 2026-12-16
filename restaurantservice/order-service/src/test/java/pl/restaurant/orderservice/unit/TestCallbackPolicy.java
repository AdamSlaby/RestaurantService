package pl.restaurant.orderservice.unit;

import pl.restaurant.orderservice.business.service.payment.PaymentCallbackPolicy;

class TestCallbackPolicy implements PaymentCallbackPolicy {
    @Override
    public String paypalSuccessUrl(String serviceUrl, Long orderId, String key) {
        return serviceUrl + "/success/" + orderId + "/" + key;
    }

    @Override
    public String paypalCancelUrl(String serviceUrl, Long orderId, String key) {
        return serviceUrl + "/cancel/" + orderId + "/" + key;
    }

    @Override
    public String payuNotifyUrl(String serviceUrl, Long orderId) {
        return serviceUrl + "/notify/" + orderId;
    }
}
