package pl.restaurant.restaurantservice.api.mapper;

import lombok.experimental.UtilityClass;
import pl.restaurant.language.Language;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.api.response.ReservationEmailInfo;
import pl.restaurant.restaurantservice.api.response.ReservationInfo;
import pl.restaurant.restaurantservice.api.response.ReservationShortInfo;
import pl.restaurant.restaurantservice.api.response.RestaurantShortInfo;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationTableEntity;

import java.time.Duration;
import java.util.Set;
import java.util.stream.Collectors;

@UtilityClass
public class ReservationMapper {
    public static ReservationInfo mapDataToInfo(ReservationEntity reservation, Set<ReservationTableEntity> tables) {
        return ReservationInfo.builder()
                .id(reservation.getReservationId())
                .tableIds(tables.stream()
                        .map(el -> el.getRestaurantTable().getTable().getTableId())
                        .collect(Collectors.toList()))
                .name(reservation.getName())
                .surname(reservation.getSurname())
                .email(reservation.getEmail())
                .phoneNr(reservation.getPhoneNr())
                .fromHour(reservation.getFromHour())
                .toHour(reservation.getToHour())
                .build();
    }

    public static ReservationShortInfo mapDataToShortInfo(ReservationEntity reservation) {
        return ReservationShortInfo.builder()
                .id(reservation.getReservationId())
                .restaurant(restaurantOf(reservation))
                .tableIds(reservation.getTables().stream()
                        .map(el -> el.getRestaurantTable().getTable().getTableId())
                        .collect(Collectors.toList()))
                .fromHour(reservation.getFromHour())
                .toHour(reservation.getToHour())
                .build();
    }

    private static RestaurantShortInfo restaurantOf(ReservationEntity reservation) {
        return reservation.getTables().stream()
                .map(table -> table.getRestaurantTable().getRestaurant())
                .map(restaurant -> new RestaurantShortInfo(restaurant.getRestaurantId(),
                        restaurant.getAddress().getCity(), restaurant.getAddress().getStreet()))
                .findFirst()
                .orElse(null);
    }

    public static ReservationEntity mapObjectToData(Reservation reservation, Duration length) {
        return ReservationEntity.builder()
                .name(reservation.getName())
                .surname(reservation.getSurname())
                .email(reservation.getEmail())
                .phoneNr(reservation.getPhoneNr())
                .fromHour(reservation.getFromHour())
                .toHour(reservation.getFromHour().plus(length))
                .build();
    }

    public static ReservationEmailInfo mapDataToEmailInfo(ReservationEntity reservationEntity, Reservation reservation,
                                                          RestaurantShortInfo restaurant, Language language) {
        return ReservationEmailInfo.builder()
                .id(reservationEntity.getReservationId())
                .language(language)
                .restaurantInfo(restaurant.getCity() + " ul." + restaurant.getStreet())
                .tableIds(reservation.getTableIds())
                .name(reservation.getName())
                .surname(reservation.getSurname())
                .email(reservation.getEmail())
                .phoneNr(reservation.getPhoneNr())
                .fromHour(reservation.getFromHour())
                .toHour(reservationEntity.getToHour())
                .build();
    }
}
