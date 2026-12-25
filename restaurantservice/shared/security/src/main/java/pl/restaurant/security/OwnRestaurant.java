package pl.restaurant.security;

import org.springframework.security.oauth2.jwt.Jwt;

@FunctionalInterface
public interface OwnRestaurant {
    Long of(Jwt caller);
}
