package pl.restaurant.orderservice.business.service.client.keycloak;

import java.time.Duration;

public interface KeycloakPolicy {
    String serverUrl();

    String realm();

    String tokenPath();

    String clientId();

    String clientSecret();

    Duration renewBefore();
}
