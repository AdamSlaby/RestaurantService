package pl.restaurant.security.chain;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "app.keycloak.client-id=own-service")
class UnauthorizedAnswerTest {
    private final HttpClient client = HttpClient.newHttpClient();

    @LocalServerPort
    private int port;

    @Test
    void aMissingTokenGetsTheSameJsonAsAForbiddenRequestWithoutAReason() throws Exception {
        HttpResponse<String> response = get("/admin", null);

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.headers().allValues("WWW-Authenticate")).containsExactly("Bearer");
        JsonNode body = JsonMapper.shared().readTree(response.body());
        assertThat(body.propertyNames()).containsExactlyInAnyOrder("timestamp", "status", "error", "path");
        assertThat(body.get("status").asInt()).isEqualTo(401);
        assertThat(body.get("error").asString()).isEqualTo("Unauthorized");
        assertThat(body.get("path").asString()).isEqualTo("/admin");
        assertThat(body.get("timestamp").asString()).endsWith("Z");
    }

    @Test
    void aRejectedTokenGetsNoReason() throws Exception {
        HttpResponse<String> response = get("/admin", "forged");

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.headers().allValues("WWW-Authenticate")).containsExactly("Bearer");
        assertThat(JsonMapper.shared().readTree(response.body()).propertyNames())
                .containsExactlyInAnyOrder("timestamp", "status", "error", "path");
        assertThat(response.body()).doesNotContainIgnoringCase("token").doesNotContainIgnoringCase("jwt");
    }

    @Test
    void aPathWithAQuoteStillGetsValidJson() throws Exception {
        HttpResponse<String> response = get("/a%22b", null);

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(JsonMapper.shared().readTree(response.body()).get("status").asInt()).isEqualTo(401);
    }

    private HttpResponse<String> get(String path, String token) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        return client.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
}
