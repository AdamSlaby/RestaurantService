package pl.restaurant.orderservice.integration;

import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.mysql.MySQLContainer;

public abstract class MysqlTest {
    @ServiceConnection
    static final MySQLContainer MYSQL = new MySQLContainer("mysql:8.4")
            .withDatabaseName("test")
            .withUsername("user")
            .withPassword("test");

    static {
        MYSQL.start();
    }
}
