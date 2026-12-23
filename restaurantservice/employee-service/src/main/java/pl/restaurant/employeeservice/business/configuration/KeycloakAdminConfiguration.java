package pl.restaurant.employeeservice.business.configuration;

import jakarta.ws.rs.client.ClientBuilder;
import org.jboss.resteasy.client.jaxrs.ResteasyClientBuilder;
import org.keycloak.OAuth2Constants;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.KeycloakBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAdminPolicy;

@Configuration(proxyBeanMethods = false)
public class KeycloakAdminConfiguration {

    @Bean(destroyMethod = "close")
    public Keycloak keycloakAdmin(KeycloakAdminPolicy policy) {
        return KeycloakBuilder.builder()
                .serverUrl(policy.serverUrl())
                .realm(policy.realm())
                .grantType(OAuth2Constants.PASSWORD)
                .username(policy.username())
                .password(policy.password())
                .clientId(policy.clientId())
                .clientSecret(policy.clientSecret())
                .resteasyClient(((ResteasyClientBuilder) ClientBuilder.newBuilder())
                        .connectionPoolSize(10)
                        .build())
                .build();
    }
}
