package pl.restaurant.dictionary;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;

public enum Language {
    PL, EN;

    public static final Language DEFAULT = PL;

    public Locale locale() {
        return Locale.of(name().toLowerCase(Locale.ROOT));
    }

    public static List<Locale> locales() {
        return Arrays.stream(values()).map(Language::locale).toList();
    }

    static Language of(Locale locale) {
        return Arrays.stream(values())
                .filter(language -> language.locale().getLanguage().equals(locale.getLanguage()))
                .findFirst()
                .orElse(DEFAULT);
    }
}
