package pl.restaurant.dictionary.autoconfigure;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.AutoConfigurationPackage;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration;
import org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration;
import org.springframework.context.annotation.Bean;
import pl.restaurant.dictionary.DatabaseDictionaries;
import pl.restaurant.dictionary.Dictionaries;
import pl.restaurant.dictionary.data.DictionaryRepo;
import pl.restaurant.language.RequestLanguage;
import pl.restaurant.language.autoconfigure.LanguageAutoConfiguration;

@AutoConfiguration(after = LanguageAutoConfiguration.class,
        before = {HibernateJpaAutoConfiguration.class, DataJpaRepositoriesAutoConfiguration.class})
@AutoConfigurationPackage(basePackageClasses = DictionaryRepo.class)
public class DictionaryAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public Dictionaries dictionaries(DictionaryRepo dictionaryRepo, RequestLanguage requestLanguage) {
        return new DatabaseDictionaries(dictionaryRepo, requestLanguage);
    }
}
