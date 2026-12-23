package pl.restaurant.employeeservice.unit;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.keycloak.admin.client.Keycloak;
import pl.restaurant.employeeservice.business.configuration.KeycloakAdminConfiguration;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAdminPolicy;

import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class KeycloakAdminConfigurationTest {
    private final AtomicReference<String> path = new AtomicReference<>();
    private final AtomicReference<String> form = new AtomicReference<>();
    private final AtomicReference<String> authorization = new AtomicReference<>();
    private HttpServer server;
    private Keycloak keycloak;

    @AfterEach
    void stop() {
        if (keycloak != null) {
            keycloak.close();
        }
        server.stop(0);
    }

    @Test
    void signsInWithTheClientsOwnServiceAccountWithoutAUserPassword() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            path.set(exchange.getRequestURI().getPath());
            form.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
            byte[] body = "{\"access_token\":\"token\",\"expires_in\":300,\"token_type\":\"Bearer\"}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        keycloak = new KeycloakAdminConfiguration().keycloakAdmin(new TestPolicy("http://127.0.0.1:" + server.getAddress().getPort()));

        assertThat(keycloak.tokenManager().getAccessTokenString()).isEqualTo("token");

        assertThat(path.get()).isEqualTo("/realms/restaurant/protocol/openid-connect/token");
        assertThat(parse(form.get())).containsExactly(Map.entry("grant_type", "client_credentials"));
        assertThat(authorization.get()).isEqualTo("Basic "
                + Base64.getEncoder().encodeToString("employee-service:secret".getBytes(StandardCharsets.UTF_8)));
    }

    private static Map<String, String> parse(String form) {
        return Arrays.stream(form.split("&"))
                .map(pair -> pair.split("=", 2))
                .collect(Collectors.toMap(pair -> URLDecoder.decode(pair[0], StandardCharsets.UTF_8),
                        pair -> pair.length > 1 ? URLDecoder.decode(pair[1], StandardCharsets.UTF_8) : ""));
    }

    private record TestPolicy(String serverUrl) implements KeycloakAdminPolicy {
        public String realm() {
            return "restaurant";
        }

        public String clientId() {
            return "employee-service";
        }

        public String clientSecret() {
            return "secret";
        }

        public List<String> clients() {
            return List.of("employee-service");
        }
    }
}
