package pl.restaurant.orderservice.api.controller;

import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.payment.PaypalService;
import pl.restaurant.orderservice.business.service.payment.PayuService;

import java.net.URI;

@RestController
@CrossOrigin
@AllArgsConstructor
public class PaymentController {
    private PaypalService paypalService;
    private PayuService payUService;
    private OnlineOrderService orderService;
    private SitePolicy sitePolicy;

    @GetMapping("/pay/paypal/{id}")
    public String payByPayPal(@PathVariable("id") Long orderId) {
        return paypalService.createPayment(orderId);
    }

    @CrossOrigin(origins = "https://www.sandbox.paypal.com/**")
    @GetMapping("/pay/cancel")
    public ResponseEntity<Void> cancelPay(@RequestParam("id") Long orderId) {
        orderService.rollbackOrder(orderId);
        return redirectToFrontend();
    }

    @CrossOrigin(origins = "https://www.sandbox.paypal.com/**")
    @GetMapping("/pay/success")
    public ResponseEntity<Void> successPay(@RequestParam("id") Long orderId) {
        try {
            if (paypalService.capturePayment(orderId)) {
                orderService.changePaymentStatus(orderId);
            } else {
                orderService.rollbackOrder(orderId);
            }
        } catch (PaypalErrorException ignored) {
        }
        return redirectToFrontend();
    }

    @GetMapping("/pay/payu/{id}")
    public String payByPayU(@PathVariable("id") Long orderId) {
        return payUService.createPayment(orderId);
    }

    @PostMapping(value = "/pay/payu/notify")
    public void notify(@RequestBody byte[] body,
                       @RequestHeader(value = "OpenPayu-Signature", required = false) String signature,
                       @RequestParam("id") Long orderId) {
        payUService.handleNotification(body, signature, orderId);
    }

    private ResponseEntity<Void> redirectToFrontend() {
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(sitePolicy.frontendUrl())).build();
    }
}
