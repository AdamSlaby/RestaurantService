package pl.restaurant.logging.boundary;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import pl.restaurant.logging.Sensitive;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

@SpringBootTest(classes = TestApplication.class)
@ExtendWith(OutputCaptureExtension.class)
class ClientLoggingTest {
    private static final String ORDERS_URL = "https://payments.example/api/v2_1/orders";

    @Autowired
    private RestClient.Builder restClientBuilder;

    @Test
    void aJsonRequestBodyIsMaskedAsItsTypeSoSensitiveFieldsAreHidden(CapturedOutput output) {
        MockRestServiceServer server = MockRestServiceServer.bindTo(restClientBuilder).build();
        RestClient client = restClientBuilder.build();
        server.expect(requestTo(ORDERS_URL)).andExpect(method(HttpMethod.POST))
                .andExpect(content().json("{\"name\":\"Jan\",\"email\":\"jan@example.com\"}", JsonCompareMode.STRICT))
                .andRespond(withSuccess("{\"orderId\":\"ABC123\"}", MediaType.APPLICATION_JSON));

        Created created = client.post().uri(ORDERS_URL).contentType(MediaType.APPLICATION_JSON)
                .body(new Buyer("Jan", "jan@example.com")).retrieve().body(Created.class);

        server.verify();
        assertThat(created).isEqualTo(new Created("ABC123"));
        assertThat(output).contains("Call POST " + ORDERS_URL + " -> 200 in ")
                .contains("request {\"name\":\"Jan\",\"email\":\"***\"}")
                .doesNotContain("jan@example.com");
    }

    @Test
    void callsToTheServiceRegistryAreNotLoggedButOtherCallsAre(CapturedOutput output) {
        MockRestServiceServer server = MockRestServiceServer.bindTo(restClientBuilder).build();
        RestClient client = restClientBuilder.build();
        server.expect(requestTo("http://localhost:8761/eureka/apps/")).andRespond(withSuccess("{\"applications\":{}}", MediaType.APPLICATION_JSON));
        server.expect(requestTo(ORDERS_URL)).andRespond(withSuccess("{\"orderId\":\"ABC123\"}", MediaType.APPLICATION_JSON));

        client.get().uri("http://localhost:8761/eureka/apps/").retrieve().body(String.class);
        client.get().uri(ORDERS_URL).retrieve().body(String.class);

        server.verify();
        assertThat(output).doesNotContain("/eureka/apps").contains("Call GET " + ORDERS_URL + " -> 200 in ");
    }

    record Buyer(String name, @Sensitive String email) {
    }

    record Created(String orderId) {
    }
}
