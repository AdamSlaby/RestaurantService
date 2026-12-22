package pl.restaurant.orderservice.business.service.payment;

import org.springframework.stereotype.Service;
import pl.restaurant.orderservice.business.exception.OrderNotFoundException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalClient;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrder;
import pl.restaurant.orderservice.business.service.client.paypal.PaypalOrderRequest;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Optional;
import java.util.UUID;

@Service
public class PaypalServiceImpl implements PaypalService {
    private final OnlineOrderService orderService;
    private final PaypalClient paypalClient;
    private final SitePolicy sitePolicy;
    private final PaymentCallbackPolicy callbackPolicy;
    private final PaymentTermsPolicy paymentTerms;

    public PaypalServiceImpl(OnlineOrderService orderService, PaypalClient paypalClient, SitePolicy sitePolicy,
                             PaymentCallbackPolicy callbackPolicy, PaymentTermsPolicy paymentTerms) {
        this.orderService = orderService;
        this.paypalClient = paypalClient;
        this.sitePolicy = sitePolicy;
        this.callbackPolicy = callbackPolicy;
        this.paymentTerms = paymentTerms;
    }

    @Override
    public String createPayment(Long orderId) {
        OnlineOrderEntity order = orderService.getOrder(orderId);
        String key = UUID.randomUUID().toString();
        PaypalOrder paypalOrder = paypalClient.createOrder(new PaypalOrderRequest(
                orderId.toString(),
                orderService.getOrderDescription(order),
                order.getPrice(),
                paymentTerms.currency(),
                callbackPolicy.paypalSuccessUrl(sitePolicy.orderServiceUrl(), orderId, key),
                callbackPolicy.paypalCancelUrl(sitePolicy.orderServiceUrl(), orderId, key)));
        orderService.savePaypalPayment(orderId, paypalOrder.id(), key);
        return paypalOrder.approvalLink();
    }

    @Override
    public void completePayment(Long orderId, String key) {
        Optional<OnlineOrderEntity> order = unpaidOrderWithKey(orderId, key);
        if (order.isEmpty()) {
            return;
        }
        if (paypalClient.captureOrder(order.get().getPaypalOrderId())) {
            orderService.changePaymentStatus(orderId);
        } else {
            orderService.rollbackOrder(orderId);
        }
    }

    @Override
    public void cancelPayment(Long orderId, String key) {
        if (unpaidOrderWithKey(orderId, key).isPresent()) {
            orderService.rollbackOrder(orderId);
        }
    }

    private Optional<OnlineOrderEntity> unpaidOrderWithKey(Long orderId, String key) {
        OnlineOrderEntity order;
        try {
            order = orderService.getOrder(orderId);
        } catch (OrderNotFoundException ex) {
            return Optional.empty();
        }
        if (order.isPaid() || key == null || order.getPaymentKey() == null || order.getPaypalOrderId() == null) {
            return Optional.empty();
        }
        boolean keyMatches = MessageDigest.isEqual(order.getPaymentKey().getBytes(StandardCharsets.UTF_8),
                key.getBytes(StandardCharsets.UTF_8));
        return keyMatches ? Optional.of(order) : Optional.empty();
    }
}
