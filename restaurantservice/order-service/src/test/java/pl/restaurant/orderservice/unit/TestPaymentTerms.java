package pl.restaurant.orderservice.unit;

import pl.restaurant.orderservice.business.service.payment.PaymentTermsPolicy;

import java.time.Duration;

record TestPaymentTerms(Duration paymentDeadline, String currency, Duration unpaidCheckWindow) implements PaymentTermsPolicy {
    static TestPaymentTerms inEuroWithinAQuarterOfAnHour() {
        return new TestPaymentTerms(Duration.ofMinutes(15), "EUR", Duration.ofHours(1));
    }
}
