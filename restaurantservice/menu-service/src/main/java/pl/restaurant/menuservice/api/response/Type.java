package pl.restaurant.menuservice.api.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class Type {
    private Integer id;
    private String name;
    private String namePl;
    private String nameEn;
}
