package pl.restaurant.newsservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.postgresql.PostgreSQLContainer;
import pl.restaurant.newsservice.api.response.NewsShortInfo;
import pl.restaurant.newsservice.data.entity.NewsEntity;
import pl.restaurant.newsservice.data.repository.NewsRepo;

import java.time.LocalDate;
import java.util.List;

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

    @Test
    void theNewsListCanBeFilteredByPublicationDate() {
        NewsEntity first = newsRepo.save(news("Pierwsza", "2026-12-19"));
        NewsEntity second = newsRepo.save(news("Druga", "2026-12-20"));

        assertThat(newsRepo.getNews(null, null, null, LocalDate.parse("2026-12-20"), PageRequest.of(0, 10)))
                .extracting(NewsShortInfo::getTitle).containsExactly("Druga");
        assertThat(newsRepo.getNews(null, null, null, null, PageRequest.of(0, 10)))
                .extracting(NewsShortInfo::getTitle).containsExactlyInAnyOrder("Pierwsza", "Druga");
        newsRepo.deleteAll(List.of(first, second));
    }

    private static NewsEntity news(String title, String publishedDate) {
        return NewsEntity.builder().employeeId(1L).title(title).content("Treść").imageKey(title + ".jpg")
                .publishedDate(LocalDate.parse(publishedDate)).build();
    }
}
