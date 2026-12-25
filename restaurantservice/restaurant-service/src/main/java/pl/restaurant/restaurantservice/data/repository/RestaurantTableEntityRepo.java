package pl.restaurant.restaurantservice.data.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pl.restaurant.restaurantservice.data.entity.FoodTableEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableEntity;
import pl.restaurant.restaurantservice.data.entity.RestaurantTableId;

import java.util.Collection;
import java.util.List;

public interface RestaurantTableEntityRepo extends JpaRepository<RestaurantTableEntity, RestaurantTableId> {
    @Query("select new pl.restaurant.restaurantservice.data.entity." +
            "FoodTableEntity(r.table.tableId, r.table.seatsNr) " +
            "from RestaurantTableEntity r where r.restaurant.restaurantId = :id " +
            "order by r.table.seatsNr asc")
    List<FoodTableEntity> getAllByRestaurantId(@Param("id") Long restaurantId);

    @Query("select r.table.tableId from RestaurantTableEntity r where r.restaurantTableId.restaurantId = :id")
    List<Long> getAllTables(@Param("id") Long restaurantId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select r from RestaurantTableEntity r
            where r.restaurantTableId.restaurantId = :restaurantId and r.restaurantTableId.tableId in :tableIds
            order by r.restaurantTableId.tableId""")
    List<RestaurantTableEntity> lockTables(@Param("restaurantId") Long restaurantId,
                                           @Param("tableIds") Collection<Long> tableIds);
}
