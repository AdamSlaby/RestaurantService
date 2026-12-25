package pl.restaurant.employeeservice.business.service.client.keycloak;

public class KeycloakAccountNotCreatedException extends RuntimeException {
    public KeycloakAccountNotCreatedException(int status) {
        super("Keycloak refused the new account with status " + status);
    }
}
