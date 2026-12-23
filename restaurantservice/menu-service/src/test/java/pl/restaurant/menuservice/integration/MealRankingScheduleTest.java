package pl.restaurant.menuservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.scheduling.config.CronTask;
import org.springframework.scheduling.config.ScheduledTaskHolder;
import org.springframework.scheduling.support.SimpleTriggerContext;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.testdatabase.PostgresTest;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = "app.meal-ranking.cron=0 30 7 2 * ?")
@ActiveProfiles("test")
class MealRankingScheduleTest extends PostgresTest {
    @Autowired
    private ScheduledTaskHolder scheduledTasks;

    @Test
    void theMealRankingRunsOnTheConfiguredSchedule() {
        assertThat(rankingTask().getExpression()).isEqualTo("0 30 7 2 * ?");
    }

    @Test
    void theMealRankingRunsAtTheBusinessZonesWallClockTime() {
        SimpleTriggerContext lastRun = new SimpleTriggerContext(Clock.fixed(Instant.parse("2026-12-15T00:00:00Z"), ZoneOffset.UTC));

        assertThat(rankingTask().getTrigger().nextExecution(lastRun)).isEqualTo(Instant.parse("2027-01-02T06:30:00Z"));
    }

    private CronTask rankingTask() {
        return scheduledTasks.getScheduledTasks().stream()
                .map(task -> task.getTask())
                .filter(CronTask.class::isInstance)
                .map(CronTask.class::cast)
                .filter(task -> task.toString().endsWith("MealServiceImpl.updateMostPopularMeals"))
                .findFirst().orElseThrow();
    }
}
