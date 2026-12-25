package pl.restaurant.mailservice.unit;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.thymeleaf.spring6.SpringTemplateEngine;
import org.thymeleaf.templateresolver.ClassLoaderTemplateResolver;
import pl.restaurant.mailservice.api.request.Address;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.OrderInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;
import pl.restaurant.mailservice.api.request.RestaurantShortInfo;
import pl.restaurant.mailservice.business.service.ConfirmationContent;
import pl.restaurant.mailservice.business.service.TemplateConfirmationContent;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class TemplateConfirmationContentTest {
    private final ConfirmationContent content = new TemplateConfirmationContent(engine());

    @Test
    void theReservationMailTellsTheGuestEverythingTheyBooked() {
        assertThat(textOf(content.ofReservation(reservation("Kowalski")))).isEqualTo("""
                Hej Jan Kowalski Dziękujemy za dokonanie rezerwacji w naszej restauracji Restaurant. \
                Poniżej znajdują się informacje na temat samej rezerwacji. \
                Identyfikator rezerwacji: 7 Adres restauracji: Kraków ul. Długa Imię i nazwisko rezerwującego: Jan Kowalski \
                Numer telefonu: 600700800 Data i godzina rozpoczęcia rezerwacji: 24.12.2026 18:00 \
                Data i godzina zakończenia rezerwacji: 24.12.2026 20:00 Numery stolików/stolika: [3, 4]""");
    }

    @Test
    void theOrderMailListsTheDishesAndTheDelivery() {
        assertThat(textOf(content.ofOrder(order("CASH", null)))).isEqualTo("""
                Hej Jan Kowalski Dziękujemy za dokonanie zamówienia w naszej restauracji Restaurant. \
                Poniżej znajdują się informacje na temat zamówienia. Informacje o zamówieniu: \
                Identyfikator zamówienia: 12 Adres restauracji: Kraków ul. Długa Imię i nazwisko rezerwującego: Jan Kowalski \
                Numer telefonu: 600700800 Adres dostawy: Wrocław ul. Krótka 5/2 50-001 Piętro: Brak Sposób płatności: Gotówka \
                Zamówienie: 1. Pierogi Ilość: 2 49.00 zł 2. Żurek Ilość: 1 18.50 zł Razem 67.50 zł""");
    }

    @Test
    void theFloorIsNamedWhenTheGuestGaveOne() {
        assertThat(textOf(content.ofOrder(order("CASH", 0)))).contains("Piętro: 0 ");
    }

    @Test
    void textFromTheGuestIsNeverReadAsHtml() {
        assertThat(content.ofReservation(reservation("<img src=x>"))).contains("&lt;img src=x&gt;").doesNotContain("<img src=x>");
    }

    @ParameterizedTest(name = "{0} is written as {1}")
    @CsvSource({"CASH, Gotówka", "CARD, Karta", "PAYPAL, PayPal", "PAYU, PayU", "Karta, Karta"})
    void theOrderMailNamesThePaymentMethodInPolish(String paymentMethod, String text) {
        assertThat(textOf(content.ofOrder(order(paymentMethod, 1)))).contains("Sposób płatności: " + text + " ");
    }

    private static ReservationEmailInfo reservation(String surname) {
        return ReservationEmailInfo.builder().id(7L).restaurantInfo("Kraków ul. Długa").tableIds(List.of(3L, 4L)).name("Jan")
                .surname(surname).email("jan@example.com").phoneNr("600700800")
                .fromHour(LocalDateTime.of(2026, 12, 24, 18, 0)).toHour(LocalDateTime.of(2026, 12, 24, 20, 0)).build();
    }

    private static OrderEmailInfo order(String paymentMethod, Integer floor) {
        return OrderEmailInfo.builder().id(12L).name("Jan").surname("Kowalski").email("jan@example.com").phoneNr("600700800")
                .restaurantInfo(new RestaurantShortInfo(1L, "Kraków", "Długa"))
                .address(new Address("Wrocław", "Krótka", "5", "2", "50-001")).floor(floor).paymentMethod(paymentMethod)
                .orders(List.of(new OrderInfo(4, "Pierogi", 2, new BigDecimal("49.00")), new OrderInfo(5, "Żurek", 1, new BigDecimal("18.50"))))
                .price(new BigDecimal("67.50")).build();
    }

    private static String textOf(String html) {
        return html.replaceAll("<[^>]*>", " ").replaceAll("\\s+", " ").strip();
    }

    private static SpringTemplateEngine engine() {
        ClassLoaderTemplateResolver resolver = new ClassLoaderTemplateResolver();
        resolver.setPrefix("templates/");
        resolver.setSuffix(".html");
        resolver.setCharacterEncoding("UTF-8");
        SpringTemplateEngine engine = new SpringTemplateEngine();
        engine.setTemplateResolver(resolver);
        return engine;
    }
}
