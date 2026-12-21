package pl.restaurant.logging.autoconfigure;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.ConfigurableApplicationContext;
import pl.restaurant.logging.BoundaryLog;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(OutputCaptureExtension.class)
class ConsoleFormatTest {
    @AfterEach
    void restoreTheReadablePattern() {
        run("--logging.structured.format.console=").close();
    }

    @Test
    void byDefaultTheConsoleWritesEcsJsonWithTheBoundaryFields(CapturedOutput output) {
        ConfigurableApplicationContext context = run();
        try {
            probe();
        } finally {
            context.close();
        }

        assertThat(lineWith(output, "Probe ")).startsWith("{").contains("\"message\":\"Probe GET /items/{id}\"")
                .contains("\"service\":{\"name\":\"format-test\"").contains("\"status\":200").contains("\"path\":\"/items/{id}\"");
    }

    @Test
    void anEmptyFormatWritesTheReadablePattern(CapturedOutput output) {
        ConfigurableApplicationContext context = run("--logging.structured.format.console=");
        try {
            probe();
        } finally {
            context.close();
        }

        assertThat(lineWith(output, "Probe ")).doesNotStartWith("{").contains(" INFO ").endsWith("Probe GET /items/{id}");
    }

    private static ConfigurableApplicationContext run(String... args) {
        return new SpringApplicationBuilder(EmptyApplication.class).web(WebApplicationType.NONE)
                .properties("spring.config.name=no-application-file", "spring.application.name=format-test")
                .run(args);
    }

    private static void probe() {
        BoundaryLog.of("Probe GET /items/{id}").field("status", 200).field("path", "/items/{id}")
                .info(LoggerFactory.getLogger("pl.restaurant.logging.http"));
    }

    private static String lineWith(CapturedOutput output, String text) {
        return output.getAll().lines().filter(line -> line.contains(text)).reduce((first, last) -> last).orElseThrow();
    }

    @SpringBootConfiguration
    static class EmptyApplication {
    }
}
