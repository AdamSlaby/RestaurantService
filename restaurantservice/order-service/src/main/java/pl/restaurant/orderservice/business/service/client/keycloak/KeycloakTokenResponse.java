package pl.restaurant.orderservice.business.service.client.keycloak;

import com.fasterxml.jackson.annotation.JsonProperty;

record KeycloakTokenResponse(@JsonProperty("access_token") String accessToken, @JsonProperty("expires_in") Long expiresIn) {
}
