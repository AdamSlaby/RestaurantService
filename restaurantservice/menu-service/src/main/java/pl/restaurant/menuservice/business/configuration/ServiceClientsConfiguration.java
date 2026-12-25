package pl.restaurant.menuservice.business.configuration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatusCode;
import org.springframework.web.client.support.RestClientHttpServiceGroupConfigurer;
import org.springframework.web.service.registry.ImportHttpServices;
import pl.restaurant.menuservice.business.exception.DishRefusalHandler;
import pl.restaurant.menuservice.business.service.client.OrderServiceClient;
import pl.restaurant.menuservice.business.service.client.SupplyServiceClient;

@Configuration
@ImportHttpServices(group = "ORDER-SERVICE", types = OrderServiceClient.class)
@ImportHttpServices(group = "SUPPLY-SERVICE", types = SupplyServiceClient.class)
public class ServiceClientsConfiguration {

    @Bean
    public RestClientHttpServiceGroupConfigurer refusalsOfOtherServices() {
        return groups -> groups.forEachClient((group, client) ->
                client.defaultStatusHandler(HttpStatusCode::is4xxClientError, new DishRefusalHandler()));
    }
}
