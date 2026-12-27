package pl.restaurant.orderservice.business.service.payment;

import tools.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;
import pl.restaurant.orderservice.api.mapper.PayuMapper;
import pl.restaurant.orderservice.api.request.payu.Notification;
import pl.restaurant.orderservice.business.exception.InvalidPayuNotificationException;
import pl.restaurant.orderservice.business.exception.OrderNotFoundException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.client.payu.PayuClient;
import pl.restaurant.orderservice.business.service.client.payu.PayuSignatureVerifier;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;
import tools.jackson.core.JacksonException;

@Service
public class PayuServiceImpl implements PayuService {
    private final OnlineOrderService orderService;
    private final ObjectMapper objectMapper;
    private final SitePolicy sitePolicy;
    private final PaymentCallbackPolicy callbackPolicy;
    private final PayuClient payuClient;
    private final PayuSignatureVerifier signatureVerifier;
    private final PaymentTermsPolicy paymentTerms;

    public PayuServiceImpl(OnlineOrderService orderService, ObjectMapper objectMapper, SitePolicy sitePolicy,
                           PaymentCallbackPolicy callbackPolicy, PayuClient payuClient,
                           PayuSignatureVerifier signatureVerifier, PaymentTermsPolicy paymentTerms) {
        this.orderService = orderService;
        this.objectMapper = objectMapper;
        this.sitePolicy = sitePolicy;
        this.callbackPolicy = callbackPolicy;
        this.payuClient = payuClient;
        this.signatureVerifier = signatureVerifier;
        this.paymentTerms = paymentTerms;
    }

    @Override
    public String createPayment(Long orderId, String secret, String customerIp) {
        OnlineOrderEntity order = orderService.getOrderToPay(orderId, secret);
        return payuClient.createOrder(PayuMapper.mapOrderToPayload(order,
                callbackPolicy.payuNotifyUrl(sitePolicy.orderServiceUrl(), orderId),
                sitePolicy.frontendUrl(),
                orderService.getOrderDescription(order), customerIp, paymentTerms.currency()));
    }

    @Override
    public void handleNotification(byte[] body, String signatureHeader, Long orderId) {
        signatureVerifier.verify(body, signatureHeader);
        Notification notification = readNotification(body);
        if (!orderId.toString().equals(notifiedOrderId(notification))) {
            throw new InvalidPayuNotificationException("The notification is about another order");
        }
        String status = notification.getOrder().getStatus();
        if (status.equals("COMPLETED")) {
            if (!orderService.getOrder(orderId).isPaid()) {
                orderService.changePaymentStatus(orderId);
            }
        } else if (status.equals("CANCELED")) {
            try {
                if (!orderService.getOrder(orderId).isPaid()) {
                    orderService.rollbackOrder(orderId);
                }
            } catch (OrderNotFoundException ignored) {
            }
        }
    }

    private Notification readNotification(byte[] body) {
        try {
            Notification notification = objectMapper.readValue(body, Notification.class);
            if (notification.getOrder() == null || notification.getOrder().getStatus() == null) {
                throw new InvalidPayuNotificationException("The notification has no order status");
            }
            return notification;
        } catch (JacksonException ex) {
            throw new InvalidPayuNotificationException("The notification cannot be read");
        }
    }

    private String notifiedOrderId(Notification notification) {
        String notifyUrl = notification.getOrder().getNotifyUrl();
        if (notifyUrl == null) {
            return null;
        }
        return UriComponentsBuilder.fromUriString(notifyUrl).build().getQueryParams().getFirst("id");
    }
}
