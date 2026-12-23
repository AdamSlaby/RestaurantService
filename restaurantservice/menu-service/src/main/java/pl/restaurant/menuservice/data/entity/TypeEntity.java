package pl.restaurant.menuservice.data.entity;

import lombok.*;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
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
@Table(name = "Type")
public class TypeEntity implements Serializable, Comparable<TypeEntity> {
    @Serial
    private static final long serialVersionUID = 2105178182015726031L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer typeId;

    @Column(length = 16, nullable = false)
    private String name;

    @OneToMany(mappedBy = "type", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private Set<MealEntity> meals;

    public TypeEntity(String name) {
        this.name = name;
    }

    @Override
    public int compareTo(TypeEntity type) {
        return String.CASE_INSENSITIVE_ORDER.compare(type.getName(), this.getName());
    }
}
