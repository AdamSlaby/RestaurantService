package pl.restaurant.mailservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.thymeleaf.ITemplateEngine;
import org.thymeleaf.context.Context;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;

import java.util.Locale;
import java.util.Map;

@Service
@AllArgsConstructor
public class TemplateConfirmationContent implements ConfirmationContent {
    private static final Locale POLISH = Locale.of("pl", "PL");
    private ITemplateEngine templateEngine;

    @Override
    public String ofReservation(ReservationEmailInfo reservation) {
        return templateEngine.process("reservation-confirmation", new Context(POLISH, Map.of("reservation", reservation)));
    }

    @Override
    public String ofOrder(OrderEmailInfo order) {
        Context context = new Context(POLISH, Map.of("order", order));
        context.setVariable("paymentMethod", paymentMethodText(order.paymentMethod()));
        return templateEngine.process("order-confirmation", context);
    }

    private static String paymentMethodText(String paymentMethod) {
        return switch (paymentMethod) {
            case "CASH" -> "Gotówka";
            case "CARD" -> "Karta";
            case "PAYPAL" -> "PayPal";
            case "PAYU" -> "PayU";
            case null, default -> paymentMethod;
        };
    }
}
