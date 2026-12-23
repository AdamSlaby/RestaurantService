package pl.restaurant.supplyservice.data.entity;

import lombok.*;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.io.Serial;
import java.io.Serializable;

@Embeddable
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@EqualsAndHashCode
public class RestaurantIngredientId implements Serializable {
    @Serial
    private static final long serialVersionUID = 8943738640176798025L;

    @Column(name = "restaurant_id")
    private Long restaurantId;

    @Column(name = "ingredient_id")
    private Integer ingredientId;
}
