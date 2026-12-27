package pl.restaurant.menuservice.data.entity;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.MapKeyEnumerated;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import pl.restaurant.language.Language;

import java.io.Serial;
import java.io.Serializable;
import java.util.EnumMap;
import java.util.Map;
import java.util.Set;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "Type")
public class TypeEntity implements Serializable {
    @Serial
    private static final long serialVersionUID = 2105178182015726032L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer typeId;

    @Column(length = 64, nullable = false)
    private String imageKey;

    @Column(nullable = false)
    private int displayOrder;

    @ElementCollection
    @CollectionTable(name = "type_name", joinColumns = @JoinColumn(name = "type_id"))
    @MapKeyColumn(name = "language", length = 2)
    @MapKeyEnumerated(EnumType.STRING)
    @Column(name = "name", length = 16, nullable = false)
    private Map<Language, String> names = new EnumMap<>(Language.class);

    @OneToMany(mappedBy = "type", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private Set<MealEntity> meals;

    public TypeEntity(Map<Language, String> names, String imageKey, int displayOrder) {
        this.names.putAll(names);
        this.imageKey = imageKey;
        this.displayOrder = displayOrder;
    }

    public String getName(Language language) {
        return names.getOrDefault(language, names.get(Language.DEFAULT));
    }

    public void rename(Map<Language, String> newNames) {
        names.putAll(newNames);
    }
}
