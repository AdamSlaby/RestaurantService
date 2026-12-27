package pl.restaurant.orderservice.api.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pl.restaurant.orderservice.api.request.PaymentStart;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.payment.PaypalService;
import pl.restaurant.orderservice.business.service.payment.PayuService;

import java.net.URI;

@RestController
@AllArgsConstructor
public class PaymentController {
    private PaypalService paypalService;
    private PayuService payUService;
    private SitePolicy sitePolicy;

    @PostMapping("/pay/paypal/{id}")
    public String payByPayPal(@PathVariable("id") Long orderId, @RequestBody @Valid PaymentStart start) {
        return paypalService.createPayment(orderId, start.secret());
    }

    @GetMapping("/pay/cancel")
    public ResponseEntity<Void> cancelPay(@RequestParam("id") Long orderId,
                                          @RequestParam(value = "key", required = false) String key) {
        paypalService.cancelPayment(orderId, key);
        return redirectToFrontend();
    }

    @GetMapping("/pay/success")
    public ResponseEntity<Void> successPay(@RequestParam("id") Long orderId,
                                           @RequestParam(value = "key", required = false) String key) {
        try {
            paypalService.completePayment(orderId, key);
        } catch (PaypalErrorException ignored) {
        }
        return redirectToFrontend();
    }

    @PostMapping("/pay/payu/{id}")
    public String payByPayU(@PathVariable("id") Long orderId, @RequestBody @Valid PaymentStart start,
                            HttpServletRequest request) {
        return payUService.createPayment(orderId, start.secret(), request.getRemoteAddr());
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
