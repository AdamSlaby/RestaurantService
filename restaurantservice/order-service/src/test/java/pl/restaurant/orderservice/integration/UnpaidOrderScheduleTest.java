package pl.restaurant.orderservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.scheduling.config.FixedDelayTask;
import org.springframework.scheduling.config.ScheduledTaskHolder;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.testdatabase.PostgresTest;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = "app.payment.terms.unpaid-check-interval=7m")
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class UnpaidOrderScheduleTest extends PostgresTest {
    @Autowired
    private ScheduledTaskHolder scheduledTasks;

    @Test
    void theUnpaidOrderCheckRunsAtTheConfiguredInterval() {
        FixedDelayTask check = scheduledTasks.getScheduledTasks().stream()
                .map(task -> task.getTask())
                .filter(FixedDelayTask.class::isInstance)
                .map(FixedDelayTask.class::cast)
                .filter(task -> task.toString().endsWith("OnlineOrderServiceImpl.checkIfOrderWasPaid"))
                .findFirst().orElseThrow();

        assertThat(check.getIntervalDuration()).isEqualTo(Duration.ofMinutes(7));
    }
}
