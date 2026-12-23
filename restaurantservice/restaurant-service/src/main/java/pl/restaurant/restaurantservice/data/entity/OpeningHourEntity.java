package pl.restaurant.restaurantservice.data.entity;

import lombok.*;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalTime;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "Opening_hour")
public class OpeningHourEntity implements Serializable {
    @Serial
    private static final long serialVersionUID = 8687222115910023411L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long hourId;

    @Column(length = 1, nullable = false)
    private int weekDayNr;

    @Column(nullable = false)
    private LocalTime fromHour;

    @Column(nullable = false)
    private LocalTime toHour;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "restaurant_id", nullable = false)
    private RestaurantEntity restaurant;
}
