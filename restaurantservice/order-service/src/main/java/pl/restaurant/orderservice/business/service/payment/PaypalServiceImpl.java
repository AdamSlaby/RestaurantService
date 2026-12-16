package pl.restaurant.orderservice.business.service.payment;

import org.springframework.stereotype.Service;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalClient;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrder;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrderRequest;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;

@Service
public class PaypalServiceImpl implements PaypalService {
    private static final String CURRENCY = "PLN";

    private final OnlineOrderService orderService;
    private final PaypalClient paypalClient;
    private final SitePolicy sitePolicy;
    private final PaymentCallbackPolicy callbackPolicy;

    public PaypalServiceImpl(OnlineOrderService orderService, PaypalClient paypalClient, SitePolicy sitePolicy,
                             PaymentCallbackPolicy callbackPolicy) {
        this.orderService = orderService;
        this.paypalClient = paypalClient;
        this.sitePolicy = sitePolicy;
        this.callbackPolicy = callbackPolicy;
    }

    @Override
    public String createPayment(Long orderId) {
        OnlineOrderEntity order = orderService.getOrder(orderId);
        PaypalOrder paypalOrder = paypalClient.createOrder(new PaypalOrderRequest(
                orderId.toString(),
                orderService.getOrderDescription(order),
                order.getPrice(),
                CURRENCY,
                callbackPolicy.paypalSuccessUrl(sitePolicy.orderServiceUrl(), orderId),
                callbackPolicy.paypalCancelUrl(sitePolicy.orderServiceUrl(), orderId)));
        orderService.savePaypalOrderId(orderId, paypalOrder.id());
        return paypalOrder.approvalLink();
    }

    @Override
    public boolean capturePayment(Long orderId) {
        String paypalOrderId = orderService.getOrder(orderId).getPaypalOrderId();
        if (paypalOrderId == null) {
            throw new PaypalErrorException("Zamówienie nie ma płatności PayPal");
        }
        return paypalClient.captureOrder(paypalOrderId);
    }
}
