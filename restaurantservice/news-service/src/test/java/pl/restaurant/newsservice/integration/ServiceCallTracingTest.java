package pl.restaurant.newsservice.integration;

import com.sun.net.httpserver.HttpServer;
import io.micrometer.tracing.Span;
import io.micrometer.tracing.Tracer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import pl.restaurant.newsservice.business.service.EmployeeServiceClient;
import pl.restaurant.testdatabase.PostgresTest;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class ServiceCallTracingTest extends PostgresTest {
    private static final AtomicReference<String> RECEIVED = new AtomicReference<>();
    private static HttpServer employeeService;

    @Autowired
    private EmployeeServiceClient client;

    @Autowired
    private Tracer tracer;

    @BeforeAll
    static void startEmployeeService() throws IOException {
        employeeService = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        employeeService.createContext("/exist/7", exchange -> {
            RECEIVED.set(exchange.getRequestHeaders().getFirst("traceparent"));
            byte[] body = "true".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        employeeService.start();
    }

    @AfterAll
    static void stopEmployeeService() {
        employeeService.stop(0);
    }

    @DynamicPropertySource
    static void employeeServiceUrl(DynamicPropertyRegistry registry) {
        registry.add("spring.cloud.discovery.client.simple.instances.EMPLOYEE-SERVICE[0].uri",
                () -> "http://127.0.0.1:" + employeeService.getAddress().getPort());
    }

    @Test
    void aServiceCallCarriesTheCurrentTraceToTheOtherService() {
        Span span = tracer.nextSpan().name("check").start();
        Tracer.SpanInScope scope = tracer.withSpan(span);
        boolean exists;
        try {
            exists = client.isAdminEmployeeExist(7L);
        } finally {
            scope.close();
            span.end();
        }

        assertThat(exists).isTrue();
        assertThat(RECEIVED.get()).startsWith("00-" + span.context().traceId() + "-");
    }
}
