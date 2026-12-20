package pl.restaurant.testdatabase;

import org.junit.jupiter.api.RepeatedTest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(classes = TableCleanupTest.TestApplication.class, properties = "spring.flyway.default-schema=demo")
class TableCleanupTest extends PostgresTest {
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @RepeatedTest(2)
    void everyTestStartsWithTheSeedsAndOtherwiseEmptyTablesWhoseIdsStartAtOne() {
        assertThat(jdbcTemplate.queryForList("select name from demo.kind", String.class)).containsExactly("seeded");
        assertThat(jdbcTemplate.queryForObject("select count(*) from demo.item", Integer.class)).isZero();
        assertThat(jdbcTemplate.queryForObject("select count(*) from demo.item_part", Integer.class)).isZero();
        assertThat(jdbcTemplate.queryForList(
                "select version from demo.flyway_schema_history where version is not null", String.class))
                .containsExactly("1");

        Integer itemId = jdbcTemplate.queryForObject(
                "insert into demo.item (name, kind_id) values ('first', 1) returning item_id", Integer.class);
        jdbcTemplate.update("insert into demo.item_part (item_id) values (?)", itemId);
        jdbcTemplate.update("insert into demo.kind (name) values ('extra')");

        assertThat(itemId).isEqualTo(1);
        jdbcTemplate.update("delete from demo.kind where name = 'extra'");
    }

    @SpringBootApplication
    static class TestApplication {
    }
}
