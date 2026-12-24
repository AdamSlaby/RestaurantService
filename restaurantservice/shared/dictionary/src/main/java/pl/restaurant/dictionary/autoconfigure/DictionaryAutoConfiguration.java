package pl.restaurant.dictionary.autoconfigure;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.AutoConfigurationPackage;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration;
import org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration;
import org.springframework.boot.webmvc.autoconfigure.WebMvcAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;
import pl.restaurant.dictionary.DatabaseDictionaries;
import pl.restaurant.dictionary.Dictionaries;
import pl.restaurant.dictionary.Language;
import pl.restaurant.dictionary.LocaleRequestLanguage;
import pl.restaurant.dictionary.RequestLanguage;
import pl.restaurant.dictionary.data.DictionaryRepo;

@AutoConfiguration(before = {WebMvcAutoConfiguration.class, HibernateJpaAutoConfiguration.class,
        DataJpaRepositoriesAutoConfiguration.class})
@AutoConfigurationPackage(basePackageClasses = DictionaryRepo.class)
public class DictionaryAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean(name = "localeResolver")
    public LocaleResolver localeResolver() {
        AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver();
        resolver.setSupportedLocales(Language.locales());
        resolver.setDefaultLocale(Language.DEFAULT.locale());
        return resolver;
    }

    @Bean
    @ConditionalOnMissingBean
    public RequestLanguage requestLanguage() {
        return new LocaleRequestLanguage();
    }

    @Bean
    @ConditionalOnMissingBean
    public Dictionaries dictionaries(DictionaryRepo dictionaryRepo, RequestLanguage requestLanguage) {
        return new DatabaseDictionaries(dictionaryRepo, requestLanguage);
    }
}
