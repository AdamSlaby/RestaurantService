package pl.restaurant.orderservice.unit;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.http.client.autoconfigure.HttpClientAutoConfiguration;
import org.springframework.boot.http.client.autoconfigure.imperative.ImperativeHttpClientAutoConfiguration;
import org.springframework.boot.http.client.autoconfigure.service.HttpServiceClientPropertiesAutoConfiguration;
import org.springframework.boot.restclient.autoconfigure.RestClientAutoConfiguration;
import org.springframework.boot.restclient.autoconfigure.service.HttpServiceClientAutoConfiguration;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.web.client.HttpServerErrorException;
import pl.restaurant.orderservice.business.configuration.ServiceClientsConfiguration;
import pl.restaurant.orderservice.business.exception.SupplyErrorException;
import pl.restaurant.orderservice.business.service.client.MenuServiceClient;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ServiceClientsConfigurationTest {
    private HttpServer otherService;

    @BeforeEach
    void startOtherService() throws IOException {
        otherService = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        otherService.start();
    }

    @AfterEach
    void stopOtherService() {
        otherService.stop(0);
    }

    @Test
    void aRefusalBecomesTheServicesOwnException() {
        assertCallFailsWith(SupplyErrorException.class, 400);
    }

    @Test
    void aFailureOfTheOtherServiceIsNotTakenForARefusal() {
        assertCallFailsWith(HttpServerErrorException.class, 500);
    }

    private void assertCallFailsWith(Class<? extends Exception> expected, int status) {
        otherService.createContext("/", exchange -> {
            byte[] body = "{\"message\":\"errors.dish.soldOut\"}".getBytes(StandardCharsets.UTF_8);
            exchange.getRequestBody().readAllBytes();
            exchange.sendResponseHeaders(status, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        new ApplicationContextRunner()
                .withConfiguration(AutoConfigurations.of(HttpClientAutoConfiguration.class,
                        ImperativeHttpClientAutoConfiguration.class, HttpServiceClientPropertiesAutoConfiguration.class,
                        RestClientAutoConfiguration.class, HttpServiceClientAutoConfiguration.class))
                .withUserConfiguration(ServiceClientsConfiguration.class)
                .withPropertyValues("spring.http.serviceclient.MENU-SERVICE.base-url=http://127.0.0.1:"
                        + otherService.getAddress().getPort())
                .run(context -> assertThatThrownBy(() -> context.getBean(MenuServiceClient.class)
                        .rollbackOrderSupplies(1L, List.of(), "Bearer token")).isInstanceOf(expected));
    }
}
