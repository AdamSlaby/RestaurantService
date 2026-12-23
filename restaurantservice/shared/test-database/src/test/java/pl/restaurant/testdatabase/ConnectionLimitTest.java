package pl.restaurant.testdatabase;

import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;
import java.sql.SQLException;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(classes = TableCleanupTest.TestApplication.class, properties = "spring.flyway.default-schema=demo")
class ConnectionLimitTest extends PostgresTest {
    @Autowired
    private DataSource dataSource;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void everyTestContextUsesASmallPoolSoManyCachedContextsFitIntoTheDatabase() throws SQLException {
        assertThat(dataSource.unwrap(HikariDataSource.class).getMaximumPoolSize()).isEqualTo(3);
        assertThat(jdbcTemplate.queryForObject("show max_connections", String.class)).isEqualTo("200");
        assertThat(jdbcTemplate.queryForObject("show fsync", String.class)).isEqualTo("off");
    }
}
