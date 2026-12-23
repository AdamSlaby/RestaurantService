package pl.restaurant.employeeservice.business.service.client.keycloak;

public class KeycloakAccountNotFoundException extends RuntimeException {
    public KeycloakAccountNotFoundException() {
        super("No Keycloak account has the requested username");
    }
}
