package pl.restaurant.employeeservice.business.service;

public interface KeycloakLoginPolicy {
    String loginUrl();

    String logoutUrl();

    String grantType();

    String clientId();

    String clientSecret();
}
