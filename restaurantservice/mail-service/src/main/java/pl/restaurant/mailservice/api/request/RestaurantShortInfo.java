package pl.restaurant.mailservice.api.request;

public record RestaurantShortInfo(Long restaurantId, String city, String street) {
    @Override
    public String toString() {
        return city + " ul. " + street;
    }
}
