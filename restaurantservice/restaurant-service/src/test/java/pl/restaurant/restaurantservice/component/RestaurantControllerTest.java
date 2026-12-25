package pl.restaurant.restaurantservice.component;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URL;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.client.EntityExchangeResult;
import org.springframework.test.web.servlet.client.RestTestClient;

import pl.restaurant.restaurantservice.api.mapper.AddressMapper;
import pl.restaurant.restaurantservice.api.mapper.RestaurantMapper;
import pl.restaurant.restaurantservice.api.request.Address;
import pl.restaurant.restaurantservice.api.request.OpeningHour;
import pl.restaurant.restaurantservice.api.request.Restaurant;
import pl.restaurant.restaurantservice.api.response.RestaurantInfo;
import pl.restaurant.restaurantservice.data.entity.AddressEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantEntity;
import pl.restaurant.restaurantservice.data.repository.AddressRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.testdatabase.PostgresTest;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@AutoConfigureMockMvc
@AutoConfigureRestTestClient
public class RestaurantControllerTest extends PostgresTest {
    @LocalServerPort
    private int port;

    @Autowired
    private RestTestClient restTestClient;

    @Autowired
    private RestaurantRepo repo;

    @Autowired
    private AddressRepo addressRepo;

    private URL base;

    @BeforeEach
    public void setUp() throws Exception {
        this.base = URI.create("http://localhost:" + port + "/").toURL();
    }

    @AfterEach
    public void clear() {
        repo.deleteAll();
    }

    @Test
    public void addRestaurantSuccess() {
        //given
        Restaurant restaurant = getRestaurant();
        //when
        EntityExchangeResult<Void> response = restTestClient.post().uri(base + "new").body(restaurant)
                .exchange().returnResult(Void.class);
        List<RestaurantEntity> all = repo.findAll();
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(all).hasSize(1);
        assertThat(all.get(0).getEmail()).isEqualTo(restaurant.getEmail());
    }

    @Test
    public void addRestaurantFailure() {
        //given
        Restaurant restaurant = getRestaurant();
        restaurant.getAddress().setCity("");
        //when
        EntityExchangeResult<Void> response = restTestClient.post().uri(base + "new").body(restaurant)
                .exchange().returnResult(Void.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    public void getRestaurantInfoSuccess() {
        //given
        Restaurant restaurant = getRestaurant();
        AddressEntity address = AddressMapper.mapObjectToData(restaurant.getAddress());
        Long restaurantId = repo.save(RestaurantMapper.mapObjectToData(restaurant, address)).getRestaurantId();
        //when
        EntityExchangeResult<RestaurantInfo> response = restTestClient
                .get().uri(base + "info/" + restaurantId).exchange().returnResult(RestaurantInfo.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody().getEmail()).isEqualTo(restaurant.getEmail());
    }

    @Test
    void openingHoursAreSentAsTimesAndTheFreeHoursAreAskedForByDay() {
        restTestClient.post().uri(base + "new").body(getRestaurant()).exchange().expectStatus().isOk();
        Long restaurantId = repo.findAll().get(0).getRestaurantId();

        restTestClient.get().uri(base + "info/" + restaurantId).exchange().expectBody()
                .jsonPath("$.openingHours[0].fromHour").isEqualTo("08:00:00")
                .jsonPath("$.openingHours[0].toHour").isEqualTo("16:00:00");
        restTestClient.get().uri(base + "reservation/hours?date=2026-12-28&people=2&restaurant=" + restaurantId)
                .exchange().expectStatus().isOk();
    }

    @Test
    public void getRestaurantInfoWhichNotExist() {
        //given
        Restaurant restaurant = getRestaurant();
        AddressEntity address = AddressMapper.mapObjectToData(restaurant.getAddress());
        Long restaurantId = repo.save(RestaurantMapper.mapObjectToData(restaurant, address)).getRestaurantId();
        //when
        EntityExchangeResult<RestaurantInfo> response = restTestClient
                .get().uri(base + "info/" + 0).exchange().returnResult(RestaurantInfo.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    private Address getAddress() {
        return Address.builder()
                .city("Kielce")
                .street("Warszawska")
                .houseNr("100")
                .flatNr("20")
                .postcode("25-300")
                .build();
    }

    private List<OpeningHour> getOpeningHours() {
        List<OpeningHour> hours = new ArrayList<>();
        for (int i = 1; i <= 7; i++)
            hours.add(getOpeningHour(i));
        return hours;
    }

    private OpeningHour getOpeningHour(int weekdayNr) {
        return OpeningHour.builder()
                .weekDayNr(weekdayNr)
                .fromHour(LocalTime.of(8, 0))
                .toHour(LocalTime.of(16, 0))
                .build();
    }

    private Restaurant getRestaurant() {
        return Restaurant.builder()
                .address(getAddress())
                .email("adsa2233@interia.pl")
                .phoneNr("303 303 303")
                .deliveryFee(BigDecimal.valueOf(5))
                .minimalDeliveryPrice(BigDecimal.valueOf(30))
                .openingHours(getOpeningHours())
                .tables(new ArrayList<>())
                .build();
    }
}
