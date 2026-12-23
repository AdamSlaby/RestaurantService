package pl.restaurant.menuservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.scheduling.config.CronTask;
import org.springframework.scheduling.config.ScheduledTaskHolder;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.testdatabase.PostgresTest;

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

    private CronTask rankingTask() {
        return scheduledTasks.getScheduledTasks().stream()
                .map(task -> task.getTask())
                .filter(CronTask.class::isInstance)
                .map(CronTask.class::cast)
                .filter(task -> task.toString().endsWith("MealServiceImpl.updateMostPopularMeals"))
                .findFirst().orElseThrow();
    }
}
