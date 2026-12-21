package pl.restaurant.logging.boundary;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = TestApplication.class)
@AutoConfigureMockMvc
@ExtendWith(OutputCaptureExtension.class)
class RequestLoggingTest {
    @Autowired
    private MockMvc mvc;

    @Test
    void aRequestIsLoggedWithItsPathPatternStatusAndMaskedBodyButNoQueryOrResponse(CapturedOutput output) throws Exception {
        mvc.perform(post("/items/7?email=query@example.com").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Zupa\",\"email\":\"jan@example.com\",\"pesel\":\"06222157267\"}"))
                .andExpect(status().isOk());

        assertThat(lineWith(output, "HTTP POST /items/{id} -> 200 in ")).contains(" INFO ");
        assertThat(output).contains("HTTP POST /items/{id} -> 200 in ")
                .contains("request {\"name\":\"Zupa\",\"email\":\"***\",\"pesel\":\"***\"}")
                .doesNotContain("jan@example.com", "06222157267", "query@example.com", "response {");
    }

    @Test
    void aFailingRequestIsLoggedWithTheExceptionTypeButNotItsMessage(CapturedOutput output) {
        assertThrows(Exception.class, () -> mvc.perform(get("/fail")));

        assertThat(output).contains("HTTP GET /fail -> 500 in ")
                .contains("(java.lang.IllegalStateException at pl.restaurant.logging.boundary.TestApplication$ItemController.fail(TestApplication.java:")
                .doesNotContain("Jan Kowalski, jan@example.com");
    }

    @Test
    void aFailingRequestIsLoggedAsAWarning(CapturedOutput output) {
        assertThrows(Exception.class, () -> mvc.perform(get("/fail")));

        assertThat(lineWith(output, "HTTP GET /fail -> 500 in ")).contains(" WARN ");
    }

    @Test
    void anUnknownPathIsLoggedWithItsStatus(CapturedOutput output) throws Exception {
        mvc.perform(get("/nowhere")).andExpect(status().isNotFound());

        assertThat(output).contains("HTTP GET /nowhere -> 404 in ");
    }

    private static String lineWith(CapturedOutput output, String text) {
        return output.getAll().lines().filter(line -> line.contains(text)).findFirst().orElseThrow();
    }
}
