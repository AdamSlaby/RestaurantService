package pl.restaurant.orderservice.business.configuration;

import org.springframework.boot.http.client.ClientHttpRequestFactoryBuilder;
import org.springframework.boot.http.client.HttpClientSettings;
import org.springframework.boot.http.client.HttpRedirects;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;
import pl.restaurant.orderservice.business.service.client.payu.PayuPolicy;

@Configuration
public class PayuHttpClientConfiguration {

    @Bean
    public RestClient payuHttpClient(RestClient.Builder restClientBuilder, PayuPolicy policy) {
        return restClientBuilder
                .requestFactory(ClientHttpRequestFactoryBuilder.detect().build(HttpClientSettings.defaults()
                        .withRedirects(HttpRedirects.DONT_FOLLOW)))
                .baseUrl(policy.apiUrl())
                .build();
    }
}
