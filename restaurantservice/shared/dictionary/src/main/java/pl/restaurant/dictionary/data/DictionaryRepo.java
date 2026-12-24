package pl.restaurant.dictionary.data;

import org.springframework.data.repository.Repository;
import pl.restaurant.dictionary.Language;

import java.util.Collection;
import java.util.List;

public interface DictionaryRepo extends Repository<DictionaryEntryEntity, Integer> {
    List<DictionaryEntryEntity> findByDictionaryAndLanguageInOrderByDictionaryId(String dictionary,
                                                                                 Collection<Language> languages);
}
