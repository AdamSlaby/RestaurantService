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

import pl.restaurant.dictionary.Language;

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
public class TypeEntity implements Serializable {
    @Serial
    private static final long serialVersionUID = 2105178182015726031L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer typeId;

    @Column(length = 16, nullable = false)
    private String namePl;

    @Column(length = 16, nullable = false)
    private String nameEn;

    @OneToMany(mappedBy = "type", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private Set<MealEntity> meals;

    public TypeEntity(String namePl, String nameEn) {
        this.namePl = namePl;
        this.nameEn = nameEn;
    }

    public String getName(Language language) {
        return language == Language.EN ? nameEn : namePl;
    }
}
