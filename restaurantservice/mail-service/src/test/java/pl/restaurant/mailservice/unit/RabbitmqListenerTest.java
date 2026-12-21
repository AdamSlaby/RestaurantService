package pl.restaurant.mailservice.unit;

import jakarta.mail.MessagingException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import pl.restaurant.mailservice.api.request.ReservationEmailInfo;
import pl.restaurant.mailservice.business.service.MailSender;
import pl.restaurant.mailservice.business.service.RabbitmqListenerImpl;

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
import static org.mockito.Mockito.verify;

@ExtendWith(OutputCaptureExtension.class)
class RabbitmqListenerTest {
    private final MailSender mailSender = mock(MailSender.class);
    private final RabbitmqListenerImpl listener = new RabbitmqListenerImpl(mailSender);

    @Test
    void aReservationIsConfirmedWithoutTheListenerWritingItToTheLog(CapturedOutput output) throws Exception {
        listener.receiveReservationMessage(reservation());

        verify(mailSender).sendMail(eq("jan@example.com"), anyString(), anyString(), eq(true), any(byte[].class));
        assertThat(output).doesNotContain("jan@example.com", "600700800", "Kowalski");
    }

    @Test
    void aConfirmationThatCannotBeBuiltFailsTheMessageSoItIsRetriedAndThenKept() throws Exception {
        MessagingException failure = new MessagingException("Invalid address jan@example.com");
        doThrow(failure).when(mailSender).sendMail(anyString(), anyString(), anyString(), anyBoolean(), any(byte[].class));

        assertThatThrownBy(() -> listener.receiveReservationMessage(reservation())).isSameAs(failure);
    }

    private static ReservationEmailInfo reservation() {
        return ReservationEmailInfo.builder().id(7L).restaurantInfo("Kraków ul. Długa").tableIds(List.of(3L)).name("Jan")
                .surname("Kowalski").email("jan@example.com").phoneNr("600700800")
                .fromHour(LocalDateTime.of(2026, 12, 24, 18, 0)).toHour(LocalDateTime.of(2026, 12, 24, 20, 0)).build();
    }
}
