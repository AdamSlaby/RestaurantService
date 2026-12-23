package pl.restaurant.logging.boundary;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = TestApplication.class, properties = "app.logging.response-payloads=true")
@AutoConfigureMockMvc
@ExtendWith(OutputCaptureExtension.class)
class ResponseLoggingTest {
    private static final String TOKEN_URL = "https://keycloak.example/realms/restaurant/protocol/openid-connect/token";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RestClient.Builder restClientBuilder;

    @Test
    void withResponsePayloadsOnTheMaskedResponseIsLoggedToo(CapturedOutput output) throws Exception {
        mvc.perform(post("/items/7").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Zupa\",\"email\":\"jan@example.com\",\"pesel\":\"06222157267\"}"))
                .andExpect(status().isOk());

        assertThat(output).contains("response {\"name\":\"Zupa\",\"email\":\"***\",\"pesel\":\"***\"}")
                .doesNotContain("jan@example.com", "06222157267");
    }

    @Test
    void aBinaryResponseIsOnlyDescribed(CapturedOutput output) throws Exception {
        mvc.perform(get("/picture")).andExpect(status().isOk());

        assertThat(output.getAll().lines().filter(line -> line.contains("HTTP GET /picture -> 200 in ")).findFirst().orElseThrow())
                .contains("response [8 bytes image/png]").doesNotContain("iVBORw");
    }

    @Test
    void anEndpointWithoutAResponseBodyLogsNoResponse(CapturedOutput output) throws Exception {
        mvc.perform(post("/notes").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Zupa\"}"))
                .andExpect(status().isOk());

        assertThat(output.getAll().lines().filter(line -> line.contains("HTTP POST /notes -> 200 in ")).findFirst().orElseThrow())
                .contains("request {\"name\":\"Zupa\",\"email\":null,\"pesel\":null}").doesNotContain("response");
    }

    @Test
    void aRestClientCallIsLoggedWithTheFormAndTheTokenResponseMasked(CapturedOutput output) {
        MockRestServiceServer server = MockRestServiceServer.bindTo(restClientBuilder).build();
        RestClient client = restClientBuilder.build();
        server.expect(requestTo(TOKEN_URL + "?trace=secret-query")).andExpect(method(HttpMethod.POST))
                .andExpect(content().formData(form()))
                .andRespond(withSuccess("{\"access_token\":\"eyJ.secret\",\"refresh_token\":\"r.secret\",\"expires_in\":300}",
                        MediaType.APPLICATION_JSON));

        String body = client.post().uri(TOKEN_URL + "?trace=secret-query").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form()).retrieve().body(String.class);

        server.verify();
        assertThat(body).contains("\"access_token\":\"eyJ.secret\"");
        assertThat(output).contains("Call POST " + TOKEN_URL + " -> 200 in ")
                .contains("request grant_type=password&client_id=order-service&username=***&password=***")
                .contains("response {\"access_token\":\"***\",\"refresh_token\":\"***\",\"expires_in\":300}")
                .doesNotContain("eyJ.secret", "r.secret", "s3cret", "secret-query", "computer");
    }

    private static MultiValueMap<String, String> form() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "password");
        form.add("client_id", "order-service");
        form.add("username", "computer");
        form.add("password", "s3cret");
        return form;
    }
}
