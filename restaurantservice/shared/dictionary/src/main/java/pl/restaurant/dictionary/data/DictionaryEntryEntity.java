package pl.restaurant.dictionary.data;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;
import pl.restaurant.dictionary.Language;

@Entity
@Immutable
@Table(name = "dictionary")
public class DictionaryEntryEntity {
    @Id
    private Integer dictionaryId;

    @Column(length = 30, nullable = false)
    private String dictionary;

    @Column(length = 30, nullable = false)
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(length = 2, nullable = false)
    private Language language;

    @Column(length = 60, nullable = false)
    private String text;

    protected DictionaryEntryEntity() {
    }

    public String getCode() {
        return code;
    }

    public Language getLanguage() {
        return language;
    }

    public String getText() {
        return text;
    }
}
