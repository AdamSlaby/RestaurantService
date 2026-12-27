package pl.restaurant.employeeservice.business.service.client.keycloak;

public interface KeycloakAccountClient {
    void createAccount(String id, AccountDetails details, String password);

    void grantRoleInEveryService(String username, String role);

    void revokeRoleInEveryService(String username, String role);

    void updateAccount(String username, AccountDetails details);

    void deleteAccount(String username);
}
