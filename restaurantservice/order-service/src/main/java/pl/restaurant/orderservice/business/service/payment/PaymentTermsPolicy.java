package pl.restaurant.orderservice.business.service.payment;

import java.time.Duration;

public interface PaymentTermsPolicy {
    Duration paymentDeadline();

    String currency();

    Duration unpaidCheckWindow();
}
