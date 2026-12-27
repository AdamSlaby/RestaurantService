package pl.restaurant.menuservice.api.response;

import lombok.*;
import pl.restaurant.menuservice.data.entity.Season;

import java.util.List;
import java.util.Map;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class MenuView {
    private Integer id;
    private Season season;
    private Map<Integer, List<MealShortView>> mealMap;
}
