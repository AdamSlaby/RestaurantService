package pl.restaurant.orderservice.unit;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.http.client.HttpClientSettings;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import pl.restaurant.orderservice.business.configuration.PayuHttpClientConfiguration;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PayuHttpClientConfigurationTest {
    private HttpServer payu;
    private final AtomicInteger redirectTargetHits = new AtomicInteger();

    @BeforeEach
    void startFakePayu() throws IOException {
        payu = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        payu.createContext("/api/v2_1/orders", exchange -> {
            byte[] body = "{\"redirectUri\":\"/summary\"}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Location", "/summary");
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(302, body.length);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(body);
            }
        });
        payu.createContext("/summary", exchange -> {
            redirectTargetHits.incrementAndGet();
            exchange.sendResponseHeaders(200, -1);
            exchange.close();
        });
        payu.start();
    }

    @AfterEach
    void stopFakePayu() {
        payu.stop(0);
    }

    @Test
    void the302AnswerOfCreateOrderIsReadAndNotFollowed() {
        RestClient client = payuClient(HttpClientSettings.defaults());

        ResponseEntity<String> response = client.post().uri("/api/v2_1/orders").body("{}").retrieve()
                .toEntity(String.class);

        assertThat(response.getStatusCode().value()).isEqualTo(302);
        assertThat(response.getBody()).contains("redirectUri");
        assertThat(redirectTargetHits).hasValue(0);
    }

    @Test
    void anAnswerSlowerThanTheConfiguredReadTimeoutIsGivenUp() {
        CountDownLatch answered = new CountDownLatch(1);
        payu.createContext("/slow", exchange -> {
            awaitQuietly(answered);
            exchange.sendResponseHeaders(200, -1);
            exchange.close();
        });
        RestClient client = payuClient(HttpClientSettings.defaults().withReadTimeout(Duration.ofMillis(200)));

        try {
            assertThatThrownBy(() -> client.get().uri("/slow").retrieve().toBodilessEntity())
                    .isInstanceOf(ResourceAccessException.class);
        } finally {
            answered.countDown();
        }
    }

    private RestClient payuClient(HttpClientSettings settings) {
        String apiUrl = "http://127.0.0.1:" + payu.getAddress().getPort();
        return new PayuHttpClientConfiguration().payuHttpClient(RestClient.builder(), settings,
                TestPayuPolicy.withSecondKey("key").withApiUrl(apiUrl));
    }

    private static void awaitQuietly(CountDownLatch latch) {
        try {
            latch.await(5, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
