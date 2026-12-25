package pl.restaurant.restaurantservice.api.controller;

import lombok.AllArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.api.response.AvailableHour;
import pl.restaurant.restaurantservice.api.response.ReservationInfo;
import pl.restaurant.restaurantservice.api.response.ReservationShortInfo;
import pl.restaurant.restaurantservice.business.service.ReservationService;
import pl.restaurant.security.RestaurantAccess;

import jakarta.validation.Valid;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/reservation")
@AllArgsConstructor
public class ReservationController {
    private ReservationService reservationService;
    private RestaurantAccess restaurantAccess;

    @GetMapping("/info/{id}")
    public ReservationInfo getReservationInfo(@PathVariable("id") Long reservationId) {
        restaurantAccess.check(reservationService.getRestaurantId(reservationId));
        return reservationService.getReservationInfo(reservationId);
    }

    @GetMapping("/list")
    public List<ReservationShortInfo> getReservations(@RequestParam("date") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
                                                          LocalDateTime dateTime,
                                                      @RequestParam(value = "restaurant", required = false)
                                                      Long restaurantId) {
        restaurantAccess.check(restaurantId);
        return reservationService.getReservations(dateTime, restaurantId);
    }

    @GetMapping("/hours")
    public List<AvailableHour> getAvailableHours(@RequestParam("date") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
                                                     LocalDateTime dateTime,
                                                 @RequestParam("people") int peopleNr,
                                                 @RequestParam("restaurant") Long restaurantId) {
        return reservationService.getAvailableHours(restaurantId, dateTime, peopleNr);
    }

    @PostMapping("/")
    public void addReservation(@RequestBody @Valid Reservation reservation) {
        reservationService.addReservation(reservation);
    }

    @DeleteMapping("/{id}")
    public void deleteReservation(@PathVariable("id") Long reservationId) {
        restaurantAccess.check(reservationService.getRestaurantId(reservationId));
        reservationService.deleteReservation(reservationId);
    }
}
