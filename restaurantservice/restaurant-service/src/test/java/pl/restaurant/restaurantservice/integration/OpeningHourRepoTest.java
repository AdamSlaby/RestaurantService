package pl.restaurant.restaurantservice.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.instancio.Select.fields;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import org.instancio.Instancio;
import org.instancio.settings.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import jakarta.persistence.GeneratedValue;
import jakarta.persistence.OneToMany;
import pl.restaurant.restaurantservice.data.entity.OpeningHourEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.repository.OpeningHourRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.testdatabase.PostgresTest;

@DataJpaTest
@ActiveProfiles("test")
public class OpeningHourRepoTest extends PostgresTest {
    private long seed;
    @Autowired
    OpeningHourRepo repo;

    @Autowired
    RestaurantRepo restaurantRepo;

    @Test
    public void getOpeningHoursByRestaurantIdInAscOrder() {
        // given
        RestaurantEntity restaurant = restaurantRepo.save(random(RestaurantEntity.class));
        RestaurantEntity restaurant2 = restaurantRepo.save(random(RestaurantEntity.class));
        repo.saveAll(getOpeningHours(restaurant));
        repo.saveAll(getOpeningHours(restaurant2));
        // when
        List<OpeningHourEntity> hours = repo.getHoursByRestaurant(restaurant.getRestaurantId());
        // then
        assertThat(hours).hasSize(7);
        assertThat(hours.get(0).getWeekDayNr()).isEqualTo(1);
        assertThat(hours.get(6).getWeekDayNr()).isEqualTo(7);
        assertThat(hours.get(0).getFromHour()).isEqualTo(LocalTime.now().withHour(8).withMinute(0)
                .withSecond(0).withNano(0));
        assertThat(hours.get(0).getToHour()).isEqualTo(LocalTime.now().withHour(16).withMinute(0)
                .withSecond(0).withNano(0));
    }

    @Test
    public void getOpeningHoursByRestaurantIdWhenDatabaseIsEmpty() {
        // given
        // when
        List<OpeningHourEntity> hours = repo.getHoursByRestaurant(1L);
        // then
        assertThat(hours).hasSize(0);
    }

    private List<OpeningHourEntity> getOpeningHours(RestaurantEntity restaurant) {
        List<OpeningHourEntity> list = new ArrayList<>();
        for (int i = 1; i <= 7; i++) {
            list.add(OpeningHourEntity.builder()
                    .weekDayNr(i)
                    .fromHour(LocalTime.now().withHour(8).withMinute(0).withSecond(0).withNano(0))
                    .toHour(LocalTime.now().withHour(16).withMinute(0).withSecond(0).withNano(0))
                    .restaurant(restaurant)
                    .build());
        }
        return list;
    }

    private <T> T random(Class<T> type) {
        return Instancio.of(type)
                .withSetting(Keys.STRING_MIN_LENGTH, 3).withSetting(Keys.STRING_MAX_LENGTH, 3)
                .withSetting(Keys.COLLECTION_MIN_SIZE, 1).withSetting(Keys.COLLECTION_MAX_SIZE, 3)
                .withSetting(Keys.JPA_ENABLED, true)
                .ignore(fields().annotated(GeneratedValue.class))
                .ignore(fields().annotated(OneToMany.class))
                .lenient()
                .withSeed(seed++)
                .create();
    }
}
