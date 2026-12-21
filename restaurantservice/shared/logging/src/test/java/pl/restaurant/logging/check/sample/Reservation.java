package pl.restaurant.logging.check.sample;

import pl.restaurant.logging.Sensitive;

public record Reservation(String restaurantEmail, @Sensitive String email, String tableId) {
}
