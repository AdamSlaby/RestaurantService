package pl.restaurant.logging.feign;

import feign.Logger;
import feign.Request;
import feign.Response;
import feign.Util;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.ThrowSite;
import pl.restaurant.logging.masking.PayloadMasker;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(OutputCaptureExtension.class)
class PayloadFeignLoggerTest {
    @Test
    void aFeignCallIsLoggedWithMaskedBodiesAndNoHeaders(CapturedOutput output) throws IOException {
        PayloadFeignLogger logger = logger(true);
        Request request = Request.create(Request.HttpMethod.POST, "http://SUPPLY-SERVICE/update/1?debug=x",
                Map.of("Authorization", List.of("Bearer eyJ.secret"), "Content-Type", List.of("application/json")),
                "[{\"id\":4,\"pesel\":\"06222157267\"}]".getBytes(StandardCharsets.UTF_8), StandardCharsets.UTF_8, null);
        Response response = Response.builder().status(200).request(request)
                .headers(Map.of("Content-Type", List.of("application/json")))
                .body("{\"pesel\":\"06222157267\",\"amount\":2}", StandardCharsets.UTF_8).build();

        Response rebuffered = logger.logAndRebufferResponse("SupplyServiceClient#updateSupplies(Long,List)",
                Logger.Level.BASIC, response, 12);

        assertThat(Util.toString(rebuffered.body().asReader(StandardCharsets.UTF_8)))
                .isEqualTo("{\"pesel\":\"06222157267\",\"amount\":2}");
        assertThat(output).contains("Feign POST http://SUPPLY-SERVICE/update/1 -> 200 in 12 ms")
                .contains("request [{\"id\":4,\"pesel\":\"***\"}]")
                .contains("response {\"pesel\":\"***\",\"amount\":2}")
                .doesNotContain("Bearer", "eyJ.secret", "06222157267", "debug=x");
    }

    @Test
    void withResponsePayloadsOffTheResponseBodyIsNeitherReadNorLogged(CapturedOutput output) throws IOException {
        Request request = Request.create(Request.HttpMethod.GET, "http://EMPLOYEE-SERVICE/name/10", Map.of(), null,
                StandardCharsets.UTF_8, null);
        Response response = Response.builder().status(200).request(request).body("Jan Kowalski", StandardCharsets.UTF_8).build();

        Response same = logger(false).logAndRebufferResponse("EmployeeServiceClient#getEmployeeFullName(String,Long)",
                Logger.Level.BASIC, response, 3);

        assertThat(same).isSameAs(response);
        assertThat(output).contains("Feign GET http://EMPLOYEE-SERVICE/name/10 -> 200 in 3 ms").doesNotContain("Jan Kowalski");
    }

    @Test
    void aFailedCallIsLoggedWithTheExceptionType(CapturedOutput output) {
        IOException failure = new IOException("connection refused to 10.0.0.7");

        IOException returned = logger(false).logIOException("MenuServiceClient#validateOrders(Long,List)", Logger.Level.BASIC,
                failure, 30);

        assertThat(returned).isSameAs(failure);
        assertThat(output).contains("Feign MenuServiceClient#validateOrders(Long,List) -> failed in 30 ms (java.io.IOException at "
                        + "pl.restaurant.logging.feign.PayloadFeignLoggerTest.aFailedCallIsLoggedWithTheExceptionType(PayloadFeignLoggerTest.java:")
                .doesNotContain("10.0.0.7");
    }

    private static PayloadFeignLogger logger(boolean responsePayloads) {
        PayloadLoggingPolicy policy = new PayloadLoggingPolicy() {
            @Override
            public Set<String> fieldsToMask() {
                return Set.of("pesel");
            }

            @Override
            public int payloadMaxLength() {
                return 500;
            }

            @Override
            public boolean responsePayloads() {
                return responsePayloads;
            }
        };
        return new PayloadFeignLogger(new PayloadMasker(policy), policy, new ThrowSite(List.of("pl.restaurant"), List.of()));
    }
}
