package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.BadCredentialsException;
import pl.restaurant.restaurantservice.business.exception.RestAuthenticationEntryPoint;
import pl.restaurant.time.ClockBusinessTime;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class RestAuthenticationEntryPointTest {

    @Test
    void stampsTheUnauthorizedAnswerWithTheMomentInUtc() throws Exception {
        RestAuthenticationEntryPoint entryPoint = new RestAuthenticationEntryPoint(new ClockBusinessTime(
                Clock.fixed(Instant.parse("2026-12-18T17:30:00.348Z"), ZoneOffset.UTC), () -> ZoneId.of("Europe/Warsaw")));
        MockHttpServletResponse response = new MockHttpServletResponse();

        entryPoint.commence(new MockHttpServletRequest("GET", "/reservation/list"), response,
                new BadCredentialsException("invalid token"));

        assertThat(response.getStatus()).isEqualTo(401);
        assertThat(response.getContentAsString()).contains("\"timestamp\": \"2026-12-18T17:30:00.348Z\"");
    }
}
