package pl.restaurant.restaurantservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import pl.restaurant.language.RequestLanguage;
import pl.restaurant.restaurantservice.api.mapper.ReservationMapper;
import pl.restaurant.restaurantservice.api.request.Reservation;
import pl.restaurant.restaurantservice.api.response.AvailableHour;
import pl.restaurant.restaurantservice.api.response.ReservationInfo;
import pl.restaurant.restaurantservice.api.response.ReservationShortInfo;
import pl.restaurant.restaurantservice.api.response.RestaurantShortInfo;
import pl.restaurant.restaurantservice.business.exception.CannotDeleteReservationException;
import pl.restaurant.restaurantservice.business.exception.ReservationAlreadyExistsException;
import pl.restaurant.restaurantservice.business.exception.ReservationNotFoundException;
import pl.restaurant.restaurantservice.business.exception.ReservationSlotNotOfferedException;
import pl.restaurant.restaurantservice.business.exception.TableNotFoundException;
import pl.restaurant.restaurantservice.business.templetemethod.AvailableHoursForLargeGroupTemplate;
import pl.restaurant.restaurantservice.business.templetemethod.AvailableHoursForSmallGroupTemplate;
import pl.restaurant.restaurantservice.business.templetemethod.AvailableHoursTemplate;
import pl.restaurant.restaurantservice.data.entity.*;
import pl.restaurant.restaurantservice.data.repository.ReservationRepo;
import pl.restaurant.restaurantservice.data.repository.ReservationTableRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantRepo;
import pl.restaurant.restaurantservice.data.repository.RestaurantTableEntityRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.BusinessTime;

import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class ReservationServiceImpl implements ReservationService {
    private ReservationRepo reservationRepo;
    private ReservationTableRepo reservationTableRepo;
    private RestaurantTableEntityRepo restaurantTableRepo;
    private RabbitTemplate rabbitTemplate;
    private RestaurantRepo restaurantRepo;
    private BusinessTime businessTime;
    private MessagingPolicy messagingPolicy;
    private ReservationPolicy reservationPolicy;
    private ReservationSlots reservationSlots;
    private RestaurantAccess restaurantAccess;
    private RequestLanguage requestLanguage;

    @Override
    public ReservationInfo getReservationInfo(Long reservationId) {
        checkAccess(reservationId);
        ReservationEntity reservation = reservationRepo.findById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        Set<ReservationTableEntity> tables = reservation.getTables();
        return ReservationMapper.mapDataToInfo(reservation, tables);
    }

    @Override
    public List<ReservationShortInfo> getReservations(LocalDate day, Long restaurantId) {
        restaurantAccess.check(restaurantId);
        LocalDateTime from = day.atStartOfDay();
        List<ReservationEntity> reservations = reservationTableRepo.getReservationsFromDate(from, from.plusDays(1), restaurantId);
        return reservations.stream()
                .map(ReservationMapper::mapDataToShortInfo)
                .collect(Collectors.toList());
    }

    @Override
    public List<AvailableHour> getAvailableHours(Long restaurantId, LocalDate day, int peopleNr) {
        Set<FoodTableEntity> tables = new LinkedHashSet<>(restaurantTableRepo.getAllByRestaurantId(restaurantId));
        List<LocalDateTime> starts = reservationSlots.startsOn(day, restaurantId);
        LocalDateTime startOfDay = day.atStartOfDay();
        List<ReservationEntity> reservations = reservationTableRepo.getOverlapping(restaurantId, startOfDay,
                startOfDay.plusDays(1).plus(reservationPolicy.length()));
        AvailableHoursTemplate template;
        if (peopleNr <= 5)
            template = new AvailableHoursForSmallGroupTemplate();
        else
            template = new AvailableHoursForLargeGroupTemplate();
        return template.getAvailableHours(tables, starts, reservations, peopleNr, reservationPolicy.length());
    }

    @Override
    @Transactional
    public void addReservation(Reservation reservation) {
        lockTables(reservation);
        checkSlotIsFree(reservation);
        ReservationEntity save = reservationRepo.save(ReservationMapper.mapObjectToData(reservation, reservationPolicy.length()));
        for (Long id : reservation.getTableIds()) {
            reservationTableRepo.save(ReservationTableEntity.builder()
                    .reservationTableId(new ReservationTableId(save.getReservationId(),
                            new RestaurantTableId(reservation.getRestaurantId(), id)))
                    .reservation(save)
                    .restaurantTable(restaurantTableRepo.getReferenceById(new RestaurantTableId(reservation.getRestaurantId(), id)))
                    .build());
        }
        Optional<RestaurantShortInfo> restaurant = restaurantRepo.getRestaurant(reservation.getRestaurantId());
        restaurant.ifPresent(restaurantShortInfo -> rabbitTemplate.convertAndSend(messagingPolicy.reservationQueue(),
                ReservationMapper.mapDataToEmailInfo(save, reservation, restaurantShortInfo, requestLanguage.current())));
    }

    private void lockTables(Reservation reservation) {
        Set<Long> tableIds = Set.copyOf(reservation.getTableIds());
        if (restaurantTableRepo.lockTables(reservation.getRestaurantId(), tableIds).size() != tableIds.size()) {
            throw new TableNotFoundException();
        }
    }

    private void checkSlotIsFree(Reservation reservation) {
        Long restaurantId = reservation.getRestaurantId();
        LocalDateTime from = reservation.getFromHour();
        if (!reservationSlots.startsOn(from.toLocalDate(), restaurantId).contains(from)) {
            throw new ReservationSlotNotOfferedException();
        }
        if (reservationTableRepo.countOverlapping(restaurantId, reservation.getTableIds(), from,
                from.plus(reservationPolicy.length())) != 0) {
            throw new ReservationAlreadyExistsException();
        }
    }

    @Override
    @Transactional
    public void deleteReservation(Long reservationId) {
        checkAccess(reservationId);
        LocalDateTime fromHour = reservationRepo.getReservationFromHour(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        if (businessTime.localNow().isAfter(fromHour))
            throw new CannotDeleteReservationException();
        reservationTableRepo.deleteAllByReservationId(reservationId);
        reservationRepo.deleteById(reservationId);
    }

    private void checkAccess(Long reservationId) {
        restaurantAccess.check(reservationTableRepo.getRestaurantId(reservationId)
                .orElseThrow(ReservationNotFoundException::new));
    }
}
