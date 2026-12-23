package pl.restaurant.restaurantservice.data.entity;

import lombok.*;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinColumns;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;

import java.io.Serial;
import java.io.Serializable;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "Reservation_Tables")
public class ReservationTableEntity implements Serializable {
    @Serial
    private static final long serialVersionUID = -6915558578910647541L;

    @EmbeddedId
    ReservationTableId reservationTableId;

    @ManyToOne(fetch = FetchType.EAGER)
    @MapsId("reservationId")
    @JoinColumn(name = "reservation_id")
    ReservationEntity reservation;

    @ManyToOne(fetch = FetchType.EAGER)
    @MapsId("tableId")
    @JoinColumns( {
            @JoinColumn(name="restaurant_id", referencedColumnName="restaurant_id"),
            @JoinColumn(name="table_id", referencedColumnName="table_id")
    } )
    RestaurantTableEntity restaurantTable;
}
