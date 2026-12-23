package pl.restaurant.employeeservice.business.service.client.keycloak;

import java.util.List;

public interface KeycloakAdminPolicy {
    String serverUrl();

    String realm();

    String clientId();

    String clientSecret();

    String username();

    String password();

    List<String> clients();
}
