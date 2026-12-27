package pl.restaurant.restaurantservice.data.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pl.restaurant.restaurantservice.data.entity.ReservationEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationTableEntity;
import pl.restaurant.restaurantservice.data.entity.ReservationTableId;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReservationTableRepo extends JpaRepository<ReservationTableEntity, ReservationTableId> {
    @Modifying
    @Query("delete from ReservationTableEntity r where r.reservation.reservationId = :id")
    void deleteAllByReservationId(@Param("id") Long reservationId);

    @Query("""
            select distinct r.restaurantTable.restaurant.restaurantId from ReservationTableEntity r
            where r.reservation.reservationId = :id""")
    Optional<Long> getRestaurantId(@Param("id") Long reservationId);

    @Query("""
            select count(r) from ReservationTableEntity r
            where r.restaurantTable.restaurant.restaurantId = :restaurantId
            and r.restaurantTable.table.tableId in :tableIds
            and r.reservation.fromHour < :to and r.reservation.toHour > :from""")
    Long countOverlapping(@Param("restaurantId") Long restaurantId, @Param("tableIds") List<Long> tableIds,
                          @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            select distinct r.reservation from ReservationTableEntity r
            where r.restaurantTable.restaurant.restaurantId = :restaurantId
            and r.reservation.fromHour < :to and r.reservation.toHour > :from""")
    List<ReservationEntity> getOverlapping(@Param("restaurantId") Long restaurantId,
                                           @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            select distinct reservation from ReservationTableEntity r join r.reservation reservation
            where reservation.fromHour >= :from and reservation.fromHour < :to
            and (:id is null or r.restaurantTable.restaurant.restaurantId = :id)
            order by reservation.fromHour, reservation.reservationId""")
    List<ReservationEntity> getReservationsFromDate(@Param("from")LocalDateTime from,
                                                    @Param("to") LocalDateTime to,
                                                    @Param("id") Long restaurantId);
}
