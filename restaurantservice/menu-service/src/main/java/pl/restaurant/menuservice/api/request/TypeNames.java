package pl.restaurant.menuservice.api.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import pl.restaurant.dictionary.Language;

import java.util.EnumMap;
import java.util.Map;

/** A meal type's name in every language; a language left out counts as an empty name, so validation reports it. */
public record TypeNames(
        Map<Language,
                @NotBlank(message = "errors.dishType.nameRequired")
                @Size(max = 15, message = "errors.dishType.nameTooLong")
                String> names) {
    public TypeNames {
        Map<Language, String> everyName = new EnumMap<>(Language.class);
        for (Language language : Language.values()) {
            everyName.put(language, names == null ? null : names.get(language));
        }
        names = everyName;
    }
}
