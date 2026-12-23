package pl.restaurant.mailservice.business.service;

public interface SenderPolicy {
    String from();

    String restaurantAddress();
}
