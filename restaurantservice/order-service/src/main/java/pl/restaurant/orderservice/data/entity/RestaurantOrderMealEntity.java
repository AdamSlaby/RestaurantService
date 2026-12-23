package pl.restaurant.orderservice.data.entity;

import lombok.*;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "RestaurantOrder_Meal")
public class RestaurantOrderMealEntity implements Serializable {
    @Serial
    private static final long serialVersionUID = 8546720274196153571L;

    @EmbeddedId
    private OrderMealId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("orderId")
    @JoinColumn(name = "order_id")
    private RestaurantOrderEntity order;

    @Column(length = 31, nullable = false)
    private String mealName;

    @Column(precision = 5, scale = 2, nullable = false)
    private BigDecimal price;

    @Column(nullable = false)
    private Integer quantity;
}
