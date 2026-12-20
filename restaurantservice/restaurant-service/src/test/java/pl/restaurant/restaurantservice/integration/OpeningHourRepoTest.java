package pl.restaurant.restaurantservice.integration;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import org.jeasy.random.EasyRandom;
import org.jeasy.random.EasyRandomParameters;
import org.jeasy.random.FieldPredicates;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import jakarta.persistence.GeneratedValue;
import pl.restaurant.restaurantservice.data.entity.OpeningHourEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.repository.OpeningHourRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.testdatabase.PostgresTest;

@DataJpaTest
@ActiveProfiles("test")
public class OpeningHourRepoTest extends PostgresTest {
    @Autowired
    OpeningHourRepo repo;

    @Autowired
    RestaurantRepo restaurantRepo;

    @Test
    public void getOpeningHoursByRestaurantIdInAscOrder() {
        // given
        EasyRandom generator = new EasyRandom(getParameters());
        RestaurantEntity restaurant = restaurantRepo.save(generator.nextObject(RestaurantEntity.class));
        RestaurantEntity restaurant2 = restaurantRepo.save(generator.nextObject(RestaurantEntity.class));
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

    @SuppressWarnings("unchecked")
    private EasyRandomParameters getParameters() {
        EasyRandomParameters parameters = new EasyRandomParameters();
        parameters.stringLengthRange(3, 3);
        parameters.collectionSizeRange(1, 3);
        parameters.excludeField(FieldPredicates.isAnnotatedWith(GeneratedValue.class));
        return parameters;
    }
}
