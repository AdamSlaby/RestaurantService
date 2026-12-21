package pl.restaurant.logging;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ThrowSiteTest {
    private final ThrowSite throwSite = new ThrowSite(List.of("pl.restaurant"), List.of("pl.restaurant.logging.http"));

    @Test
    void theInnermostApplicationFrameOfTheRootCauseIsTheSite() {
        IllegalStateException root = failure(new IllegalStateException("Jan Kowalski"),
                frame("java.net.Socket", "connect"),
                frame("org.springframework.web.client.DefaultRestClient", "exchange"),
                frame("pl.restaurant.orderservice.OrderService", "pay", 87),
                frame("pl.restaurant.orderservice.OrderController", "pay", 40));
        RuntimeException wrapper = failure(new RuntimeException(root), frame("pl.restaurant.orderservice.Wrapper", "call", 12));

        assertThat(throwSite.of(wrapper)).isEqualTo("pl.restaurant.orderservice.OrderService.pay(OrderService.java:87)");
    }

    @Test
    void framesOfSkippedPackagesAreNotTheSite() {
        IllegalStateException failure = failure(new IllegalStateException(),
                frame("pl.restaurant.logging.http.RequestLoggingFilter", "doFilterInternal", 36),
                frame("pl.restaurant.orderservice.OrderController", "pay", 40));

        assertThat(throwSite.of(failure)).isEqualTo("pl.restaurant.orderservice.OrderController.pay(OrderController.java:40)");
    }

    @Test
    void withoutAnApplicationFrameTheFirstFrameOfTheRootCauseIsTheSite() {
        IllegalStateException root = failure(new IllegalStateException(), frame("java.net.Socket", "connect"));
        RuntimeException wrapper = failure(new RuntimeException(root), frame("org.springframework.Wrapper", "call"));

        assertThat(throwSite.of(wrapper)).isEqualTo("java.net.Socket.connect(Socket.java:1)");
    }

    @Test
    void theDescriptionIsTheTypeAndTheSiteButNeverTheMessage() {
        IllegalStateException failure = failure(new IllegalStateException("jan@example.com"),
                frame("pl.restaurant.orderservice.OrderService", "pay", 87));
        IllegalStateException withoutFrames = failure(new IllegalStateException("jan@example.com"));

        assertThat(throwSite.describe(failure))
                .isEqualTo("java.lang.IllegalStateException at pl.restaurant.orderservice.OrderService.pay(OrderService.java:87)");
        assertThat(throwSite.describe(withoutFrames)).isEqualTo("java.lang.IllegalStateException");
    }

    @Test
    void aCycleOfCausesEnds() {
        RuntimeException first = failure(new RuntimeException(), frame("java.lang.Thread", "run"));
        RuntimeException second = failure(new RuntimeException(), frame("java.lang.Thread", "run"));
        first.initCause(second);
        second.initCause(first);

        assertThat(throwSite.of(first)).isEqualTo("java.lang.Thread.run(Thread.java:1)");
    }

    private static <T extends Throwable> T failure(T failure, StackTraceElement... frames) {
        failure.setStackTrace(frames);
        return failure;
    }

    private static StackTraceElement frame(String type, String method) {
        return frame(type, method, 1);
    }

    private static StackTraceElement frame(String type, String method, int line) {
        return new StackTraceElement(type, method, type.substring(type.lastIndexOf('.') + 1) + ".java", line);
    }
}
