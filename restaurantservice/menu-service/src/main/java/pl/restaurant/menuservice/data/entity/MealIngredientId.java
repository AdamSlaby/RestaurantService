package pl.restaurant.menuservice.data.entity;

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
public class MealIngredientId implements Serializable {
    @Serial
    private static final long serialVersionUID = -805187485654613666L;

    @Column(name = "meal_id")
    private Integer mealId;

    @Column(name = "ingredient_id")
    private Integer ingredientId;
}
