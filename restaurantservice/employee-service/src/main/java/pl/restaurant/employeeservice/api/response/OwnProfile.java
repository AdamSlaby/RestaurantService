package pl.restaurant.employeeservice.api.response;

public record OwnProfile(Long employeeId, String fullName, String role, Long restaurantId) {
}
