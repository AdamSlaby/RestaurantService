package pl.restaurant.mailservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Service;
import org.thymeleaf.ITemplateEngine;
import org.thymeleaf.context.Context;
import pl.restaurant.language.Language;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;

import java.util.Locale;
import java.util.Map;
import java.util.Objects;

@Service
@AllArgsConstructor
public class TemplateConfirmationContent implements ConfirmationContent {
    private ITemplateEngine templateEngine;
    private MessageSource messageSource;

    @Override
    public Confirmation ofReservation(ReservationEmailInfo reservation) {
        return confirmation("reservation", reservation.language(), Map.of("reservation", reservation));
    }

    @Override
    public Confirmation ofOrder(OrderEmailInfo order) {
        return confirmation("order", order.language(), Map.of("order", order,
                "paymentMethod", paymentMethodText(order.paymentMethod(), order.language().locale())));
    }

    private Confirmation confirmation(String name, Language language, Map<String, Object> variables) {
        Locale locale = language.locale();
        return new Confirmation(messageSource.getMessage(name + ".subject", null, locale),
                templateEngine.process(name + "-confirmation", new Context(locale, variables)));
    }

    private String paymentMethodText(String paymentMethod, Locale locale) {
        return messageSource.getMessage("paymentMethod." + paymentMethod, null,
                Objects.requireNonNullElse(paymentMethod, ""), locale);
    }
}
