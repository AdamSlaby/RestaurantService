package pl.restaurant.newsservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.postgresql.PostgreSQLContainer;
import pl.restaurant.newsservice.data.entity.NewsEntity;
import pl.restaurant.newsservice.data.repository.NewsRepo;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.properties.hibernate.hbm2ddl.create_namespaces=false"})
@ActiveProfiles("test")
class NewsSchemaTest {
    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18");

    static {
        POSTGRES.start();
    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private NewsRepo newsRepo;

    @Test
    void theMigrationsCreateTheNewsSchemaThatTheEntitiesExpect() {
        assertThat(jdbcTemplate.queryForList(
                "select table_name from information_schema.tables where table_schema = 'news' order by table_name",
                String.class)).containsExactly("flyway_schema_history", "news");
        assertThat(jdbcTemplate.queryForList(
                "select version from news.flyway_schema_history where success and version is not null order by installed_rank",
                String.class)).containsExactly("1");
    }

    @Test
    void newsIsStoredAndReadBackInThePostgresqlSchema() {
        NewsEntity saved = newsRepo.save(NewsEntity.builder().employeeId(1L).title("Nowe danie")
                .content("Od jutra w menu").imageKey("a.jpg").publishedDate(LocalDate.parse("2026-12-20")).build());

        assertThat(newsRepo.findById(saved.getNewsId()).orElseThrow().getPublishedDate())
                .isEqualTo(LocalDate.parse("2026-12-20"));
        newsRepo.deleteById(saved.getNewsId());
    }
}
