package pl.restaurant.orderservice.unit;

import pl.restaurant.orderservice.business.service.payment.PaymentCallbackPolicy;

class TestCallbackPolicy implements PaymentCallbackPolicy {
    @Override
    public String paypalSuccessUrl(String serviceUrl, Long orderId) {
        return serviceUrl + "/success/" + orderId;
    }

    @Override
    public String paypalCancelUrl(String serviceUrl, Long orderId) {
        return serviceUrl + "/cancel/" + orderId;
    }

    @Override
    public String payuNotifyUrl(String serviceUrl, Long orderId) {
        return serviceUrl + "/notify/" + orderId;
    }
}
