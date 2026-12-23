package pl.restaurant.testdatabase;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

public abstract class PostgresTest {
    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18")
            .withCommand("postgres", "-c", "fsync=off", "-c", "max_connections=200");

    private static final String TABLES = """
            select quote_ident(schemaname) || '.' || quote_ident(tablename)
            from pg_tables
            where schemaname not in ('pg_catalog', 'information_schema')
              and tablename <> 'flyway_schema_history'
            order by 1
            """;

    private static Set<String> seededTables;

    static {
        POSTGRES.start();
    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @DynamicPropertySource
    static void smallConnectionPool(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.hikari.maximum-pool-size", () -> 3);
    }

    @BeforeEach
    void emptyTablesExceptSeeds() {
        List<String> tables = jdbcTemplate.queryForList(TABLES, String.class);
        if (seededTables == null) {
            seededTables = tables.stream().filter(this::hasRows).collect(Collectors.toUnmodifiableSet());
        }
        List<String> emptied = tables.stream().filter(table -> !seededTables.contains(table)).toList();
        if (!emptied.isEmpty()) {
            jdbcTemplate.execute("truncate table " + String.join(", ", emptied) + " restart identity");
        }
    }

    private boolean hasRows(String table) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject("select exists (select 1 from " + table + ")", Boolean.class));
    }
}
