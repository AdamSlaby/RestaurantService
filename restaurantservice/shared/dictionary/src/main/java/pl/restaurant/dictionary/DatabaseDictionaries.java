package pl.restaurant.dictionary;

import pl.restaurant.dictionary.data.DictionaryEntryEntity;
import pl.restaurant.dictionary.data.DictionaryRepo;
import pl.restaurant.language.Language;
import pl.restaurant.language.RequestLanguage;

import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class DatabaseDictionaries implements Dictionaries {
    private final DictionaryRepo dictionaryRepo;
    private final RequestLanguage requestLanguage;

    public DatabaseDictionaries(DictionaryRepo dictionaryRepo, RequestLanguage requestLanguage) {
        this.dictionaryRepo = dictionaryRepo;
        this.requestLanguage = requestLanguage;
    }

    @Override
    public Map<String, String> texts(String dictionary) {
        Language language = requestLanguage.current();
        List<DictionaryEntryEntity> entries = dictionaryRepo
                .findByDictionaryAndLanguageInOrderByDictionaryId(dictionary, EnumSet.of(language, Language.DEFAULT));
        Map<String, String> texts = new LinkedHashMap<>();
        for (DictionaryEntryEntity entry : entries) {
            if (entry.getLanguage() == language) {
                texts.put(entry.getCode(), entry.getText());
            } else {
                texts.putIfAbsent(entry.getCode(), entry.getText());
            }
        }
        return texts;
    }
}
