package pl.restaurant.logging.boundary;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(classes = TestApplication.class, webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ExtendWith(OutputCaptureExtension.class)
class ServerLoggingTest {
    private static final String CONTROLLER = "pl.restaurant.logging.boundary.TestApplication$ItemController";

    private final HttpClient http = HttpClient.newHttpClient();

    @LocalServerPort
    private int port;

    @Test
    void aSuccessfulRequestIsLoggedOnlyByUs(CapturedOutput output) throws Exception {
        send(HttpRequest.newBuilder(uri("/items/1")).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"name\":\"Warm-up\"}")));
        waitFor(output, "HTTP POST /items/{id} -> 200 in ");
        int before = output.getAll().length();
        HttpRequest.Builder request = HttpRequest.newBuilder(uri("/items/7")).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"name\":\"Zupa\",\"email\":\"jan@example.com\"}"));

        assertThat(send(request).statusCode()).isEqualTo(200);
        Thread.sleep(300);

        List<String> lines = output.getAll().substring(before).lines().filter(line -> !line.isBlank()).toList();
        assertThat(lines).singleElement().asString().contains(" INFO ")
                .contains("pl.restaurant.logging.http").contains("HTTP POST /items/{id} -> 200 in ")
                .contains("request {\"name\":\"Zupa\",\"email\":\"***\"").doesNotContain("jan@example.com");
    }

    @Test
    void anUncaughtExceptionIsLoggedOnceAsAWarningWithItsThrowSiteAndWithoutItsMessage(CapturedOutput output) throws Exception {
        assertThat(send(HttpRequest.newBuilder(uri("/fail"))).statusCode()).isEqualTo(500);

        assertThat(lineWith(output, "HTTP GET /fail -> 500 in ")).contains(" WARN ")
                .contains("(java.lang.IllegalStateException at " + CONTROLLER + ".fail(TestApplication.java:");
        assertThat(output).doesNotContain("Jan Kowalski", "Servlet.service()");
    }

    @Test
    void anExceptionAHandlerTurnsIntoA500IsLoggedWithItsTypeAndThrowSite(CapturedOutput output) throws Exception {
        assertThat(send(HttpRequest.newBuilder(uri("/handled"))).statusCode()).isEqualTo(500);

        assertThat(lineWith(output, "HTTP GET /handled -> 500 in ")).contains(" WARN ")
                .contains("(pl.restaurant.logging.boundary.TestApplication$HandledFailure at " + CONTROLLER + ".handled(TestApplication.java:");
        assertThat(output).doesNotContain("Jan Kowalski");
    }

    @Test
    void anUnreadableBodyIsLoggedOnceWithItsTypeAndWithoutTheRejectedValue(CapturedOutput output) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(uri("/orders")).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"quantity\":\"jan@example.com\"}"));

        assertThat(send(request).statusCode()).isEqualTo(400);

        assertThat(lineWith(output, "HTTP POST /orders -> 400 in ")).contains(" INFO ")
                .contains("(org.springframework.http.converter.HttpMessageNotReadableException)").doesNotContain(" at ");
        assertThat(output).doesNotContain("jan@example.com", "Resolved [");
    }

    private HttpResponse<String> send(HttpRequest.Builder request) throws Exception {
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }

    private static void waitFor(CapturedOutput output, String text) throws InterruptedException {
        for (int i = 0; i < 50 && !output.getAll().contains(text); i++) {
            Thread.sleep(100);
        }
    }

    private static String lineWith(CapturedOutput output, String text) {
        return output.getAll().lines().filter(line -> line.contains(text)).findFirst().orElseThrow();
    }
}
