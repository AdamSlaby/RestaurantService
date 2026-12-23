package pl.restaurant.time;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(OutputCaptureExtension.class)
class JvmTimeZoneCheckTest {

    @ParameterizedTest
    @ValueSource(strings = {"UTC", "Etc/UTC", "Z", "GMT"})
    void acceptsUtcUnderAnyOfItsNames(String zone, CapturedOutput output) {
        JvmTimeZoneCheck check = new JvmTimeZoneCheck(ZoneId.of(zone));

        check.warnUnlessUtc();

        assertThat(check.isUtc()).isTrue();
        assertThat(output).doesNotContain("not UTC");
    }

    @Test
    void warnsWhenTheJvmRunsInAnotherZone(CapturedOutput output) {
        JvmTimeZoneCheck check = new JvmTimeZoneCheck(ZoneId.of("Europe/Warsaw"));

        check.warnUnlessUtc();

        assertThat(check.isUtc()).isFalse();
        assertThat(output).contains("WARN").contains("Europe/Warsaw, not UTC");
    }
}
