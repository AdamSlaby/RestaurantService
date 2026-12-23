package pl.restaurant.logging.boundary;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = TestApplication.class)
@AutoConfigureMockMvc
class TracingLoggingTest {
    private static final String USER = "6f1c2a7e-6b0f-4d1e-9c3a-2f7d8e9a1b2c";

    private final Logger logger = (Logger) LoggerFactory.getLogger("pl.restaurant.logging.http");
    private final ListAppender<ILoggingEvent> events = new ListAppender<>();

    @Autowired
    private MockMvc mvc;

    @BeforeEach
    void attach() {
        events.start();
        logger.addAppender(events);
    }

    @AfterEach
    void detach() {
        logger.detachAppender(events);
        SecurityContextHolder.clearContext();
    }

    @Test
    void theRequestLineCarriesTheTraceAndTheAuthenticatedUsersId() throws Exception {
        SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken(USER, null, "ROLE_admin"));

        mvc.perform(post("/items/7").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Zupa\"}"))
                .andExpect(status().isOk());

        ILoggingEvent line = events.list.stream().filter(event -> event.getFormattedMessage().startsWith("HTTP POST /items/{id}"))
                .findFirst().orElseThrow();
        Map<String, Object> fields = line.getKeyValuePairs().stream().collect(Collectors.toMap(pair -> pair.key, pair -> pair.value));
        assertThat(fields).containsEntry("userId", USER);
        assertThat(line.getMDCPropertyMap().get("traceId")).matches("[0-9a-f]{32}");
    }

    @Test
    void aRequestWithoutAUserHasNoUserId() throws Exception {
        mvc.perform(post("/items/7").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Zupa\"}"))
                .andExpect(status().isOk());

        ILoggingEvent line = events.list.stream().filter(event -> event.getFormattedMessage().startsWith("HTTP POST /items/{id}"))
                .findFirst().orElseThrow();
        assertThat(line.getKeyValuePairs().stream().map(pair -> pair.key)).doesNotContain("userId");
    }
}
