package pl.restaurant.restaurantservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.restaurantservice.data.entity.FoodTableEntity;
import pl.restaurant.restaurantservice.data.entity.OpeningHourEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableEntity;

import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

public class EntityCollectionDefaultsTest {

    @Test
    public void restaurantBuiltWithBuilderStartsWithEmptySets() {
        RestaurantEntity restaurant = RestaurantEntity.builder().build();

        assertThat(restaurant.getOpeningHourEntities()).isNotNull().isEmpty();
        assertThat(restaurant.getRestaurantTables()).isNotNull().isEmpty();
        restaurant.getOpeningHourEntities().add(new OpeningHourEntity());
        restaurant.getRestaurantTables().add(new RestaurantTableEntity());
    }

    @Test
    public void restaurantCreatedWithConstructorStartsWithEmptySets() {
        RestaurantEntity restaurant = new RestaurantEntity();

        assertThat(restaurant.getOpeningHourEntities()).isNotNull().isEmpty();
        assertThat(restaurant.getRestaurantTables()).isNotNull().isEmpty();
    }

    @Test
    public void tableBuiltWithBuilderStartsWithEmptySet() {
        FoodTableEntity table = FoodTableEntity.builder().seatsNr(4).build();

        assertThat(table.getRestaurantTables()).isNotNull().isEmpty();
        table.getRestaurantTables().add(new RestaurantTableEntity());
    }

    @Test
    public void tableCreatedWithConstructorStartsWithEmptySet() {
        assertThat(new FoodTableEntity().getRestaurantTables()).isNotNull().isEmpty();
    }

    @Test
    public void builderKeepsSetsThatAreGiven() {
        RestaurantEntity restaurant = RestaurantEntity.builder()
                .restaurantTables(new HashSet<>(Set.of(new RestaurantTableEntity())))
                .build();

        assertThat(restaurant.getRestaurantTables()).hasSize(1);
    }
}
