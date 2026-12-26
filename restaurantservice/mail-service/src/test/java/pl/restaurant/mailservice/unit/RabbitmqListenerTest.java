package pl.restaurant.mailservice.unit;

import jakarta.mail.MessagingException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.core.io.AbstractResource;
import pl.restaurant.mailservice.api.request.Address;
import pl.restaurant.mailservice.api.request.OrderEmailInfo;
import pl.restaurant.mailservice.api.request.OrderInfo;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;
import pl.restaurant.mailservice.api.request.RestaurantShortInfo;
import pl.restaurant.mailservice.business.service.Confirmation;
import pl.restaurant.mailservice.business.service.ConfirmationContent;
import pl.restaurant.mailservice.business.service.MailSender;
import pl.restaurant.mailservice.business.service.RabbitmqListenerImpl;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(OutputCaptureExtension.class)
class RabbitmqListenerTest {
    private final MailSender mailSender = mock(MailSender.class);
    private final ConfirmationContent content = mock(ConfirmationContent.class);
    private final TrackedLogo logo = new TrackedLogo();
    private final RabbitmqListenerImpl listener = new RabbitmqListenerImpl(mailSender, content, logo);

    @BeforeEach
    void setUp() {
        when(content.ofReservation(any())).thenReturn(new Confirmation("booked", "reservation"));
        when(content.ofOrder(any())).thenReturn(new Confirmation("ordered", "order"));
    }

    @Test
    void aReservationIsConfirmedWithoutTheListenerWritingItToTheLog(CapturedOutput output) throws Exception {
        listener.receiveReservationMessage(reservation());

        verify(mailSender).sendMail(eq("jan@example.com"), eq("booked"), eq("reservation"), eq(true), any(byte[].class));
        assertThat(output).doesNotContain("jan@example.com", "600700800", "Kowalski");
    }

    @Test
    void aConfirmationThatCannotBeBuiltFailsTheMessageSoItIsRetriedAndThenKept() throws Exception {
        MessagingException failure = new MessagingException("Invalid address jan@example.com");
        doThrow(failure).when(mailSender).sendMail(anyString(), anyString(), anyString(), anyBoolean(), any(byte[].class));

        assertThatThrownBy(() -> listener.receiveReservationMessage(reservation())).isSameAs(failure);
    }

    @Test
    void theLogoIsSentAndItsStreamClosedForEveryMessage() throws Exception {
        listener.receiveReservationMessage(reservation());
        listener.receiveOrderMessage(OrderEmailInfo.builder().id(12L).name("Jan").surname("Kowalski").email("jan@example.com")
                .restaurantInfo(new RestaurantShortInfo(1L, "Kraków", "Długa")).address(new Address("Wrocław", "Krótka", "5", "2", "50-001"))
                .orders(List.of(new OrderInfo(4, "Pierogi", 2, new BigDecimal("24.50")))).price(new BigDecimal("49.00")).build());

        verify(mailSender, times(2)).sendMail(anyString(), anyString(), anyString(), eq(true), eq(TrackedLogo.CONTENT));
        assertThat(logo.opened).isEqualTo(2);
        assertThat(logo.closed).isEqualTo(2);
    }

    private static ReservationEmailInfo reservation() {
        return ReservationEmailInfo.builder().id(7L).restaurantInfo("Kraków ul. Długa").tableIds(List.of(3L)).name("Jan")
                .surname("Kowalski").email("jan@example.com").phoneNr("600700800")
                .fromHour(LocalDateTime.of(2026, 12, 24, 18, 0)).toHour(LocalDateTime.of(2026, 12, 24, 20, 0)).build();
    }

    static class TrackedLogo extends AbstractResource {
        static final byte[] CONTENT = {1, 2, 3};

        int opened;
        int closed;

        @Override
        public String getDescription() {
            return "tracked logo";
        }

        @Override
        public InputStream getInputStream() {
            opened++;
            return new ByteArrayInputStream(CONTENT) {
                @Override
                public void close() {
                    closed++;
                }
            };
        }
    }
}
