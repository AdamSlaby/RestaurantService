package pl.restaurant.restaurantservice.data.entity;

import lombok.*;

import jakarta.persistence.CascadeType;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.io.Serial;
import java.io.Serializable;
import java.util.Set;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "Restaurant_Tables")
public class RestaurantTableEntity implements Serializable {
    @Serial
    private static final long serialVersionUID = 5169200688520892728L;
    @EmbeddedId
    RestaurantTableId restaurantTableId;

    @ManyToOne(fetch = FetchType.EAGER)
    @MapsId("restaurantId")
    @JoinColumn(name = "restaurant_id")
    RestaurantEntity restaurant;

    @ManyToOne(fetch = FetchType.EAGER)
    @MapsId("tableId")
    @JoinColumn(name = "table_id")
    FoodTableEntity table;

    @OneToMany(mappedBy = "restaurantTable", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    Set<ReservationTableEntity> reservationTables;
}
