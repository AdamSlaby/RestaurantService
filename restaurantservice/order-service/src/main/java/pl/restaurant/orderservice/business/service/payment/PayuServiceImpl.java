package pl.restaurant.orderservice.business.service.payment;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.DigestUtils;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;
import pl.restaurant.orderservice.api.mapper.PayuMapper;
import pl.restaurant.orderservice.api.request.payu.Notification;
import pl.restaurant.orderservice.api.request.payu.PayuAuthResponse;
import pl.restaurant.orderservice.api.request.payu.PayuResponse;
import pl.restaurant.orderservice.api.response.payu.Payload;
import pl.restaurant.orderservice.business.exception.InvalidPayuNotificationException;
import pl.restaurant.orderservice.business.exception.InvalidPayuSignatureException;
import pl.restaurant.orderservice.business.exception.OrderNotFoundException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

@Service
public class PayuServiceImpl implements PayuService {
    //change it every time when start ngrok
    private static final String NOTIFY_URL = "https://86d9-31-178-44-241.eu.ngrok.io/pay/payu/notify?id=";

    @Value("${app.payu.posId}")
    private String posId;

    @Value("${app.payu.md5}")
    private String secondKey;

    @Value("${app.payu.clientId}")
    private String clientId;

    @Value("${app.payu.secret}")
    private String secret;

    private OnlineOrderService orderService;
    private ObjectMapper objectMapper;
    private SitePolicy sitePolicy;

    public PayuServiceImpl(OnlineOrderService orderService, ObjectMapper objectMapper, SitePolicy sitePolicy) {
        this.orderService = orderService;
        this.objectMapper = objectMapper;
        this.sitePolicy = sitePolicy;
    }

    @Override
    public void handleNotification(byte[] body, String signatureHeader, Long orderId) {
        verifySignature(body, signatureHeader);
        Notification notification = readNotification(body);
        if (!orderId.toString().equals(notifiedOrderId(notification))) {
            throw new InvalidPayuNotificationException("Powiadomienie dotyczy innego zamówienia");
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

    private void verifySignature(byte[] body, String signatureHeader) {
        if (signatureHeader == null) {
            throw new InvalidPayuSignatureException();
        }
        Map<String, String> parts = new HashMap<>();
        for (String part : signatureHeader.split(";")) {
            String[] keyValue = part.split("=", 2);
            if (keyValue.length == 2) {
                parts.put(keyValue[0].trim(), keyValue[1].trim());
            }
        }
        String signature = parts.get("signature");
        if (signature == null || !"MD5".equalsIgnoreCase(parts.get("algorithm"))) {
            throw new InvalidPayuSignatureException();
        }
        byte[] key = secondKey.getBytes(StandardCharsets.UTF_8);
        byte[] signed = Arrays.copyOf(body, body.length + key.length);
        System.arraycopy(key, 0, signed, body.length, key.length);
        String expected = DigestUtils.md5DigestAsHex(signed);
        if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII),
                signature.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.US_ASCII))) {
            throw new InvalidPayuSignatureException();
        }
    }

    private Notification readNotification(byte[] body) {
        try {
            Notification notification = objectMapper.readValue(body, Notification.class);
            if (notification.getOrder() == null || notification.getOrder().getStatus() == null) {
                throw new InvalidPayuNotificationException("Powiadomienie nie zawiera statusu zamówienia");
            }
            return notification;
        } catch (IOException ex) {
            throw new InvalidPayuNotificationException("Powiadomienie ma nieprawidłowy format");
        }
    }

    private String notifiedOrderId(Notification notification) {
        String notifyUrl = notification.getOrder().getNotifyUrl();
        if (notifyUrl == null) {
            return null;
        }
        return UriComponentsBuilder.fromUriString(notifyUrl).build().getQueryParams().getFirst("id");
    }

    @Override
    public String createPayment(Long orderId) {
        OnlineOrderEntity order = orderService.getOrder(orderId);
        PayuAuthResponse payuResponse = getAccessToken();
        Payload data = PayuMapper.mapOrderToPayload(order, posId, NOTIFY_URL + orderId, sitePolicy.frontendUrl(),
                orderService.getOrderDescription(order));
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(payuResponse.getAccess_token());
        HttpEntity<Payload> request = new HttpEntity<>(data, headers);
        PayuResponse payuDetails = restTemplate.postForObject("https://secure.snd.payu.com/api/v2_1/orders",
                request, PayuResponse.class);
        assert payuDetails != null;
        return payuDetails.getRedirectUri();
    }

    private PayuAuthResponse getAccessToken() {
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        HttpEntity<String> request = new HttpEntity<>("grant_type=client_credentials&client_id=" + clientId + "&client_secret=" + secret, headers);
        return restTemplate.postForObject("https://secure.snd.payu.com/pl/standard/user/oauth/authorize",
                request, PayuAuthResponse.class);
    }
}
