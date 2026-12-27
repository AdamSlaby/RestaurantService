package pl.restaurant.language.autoconfigure;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.webmvc.autoconfigure.WebMvcAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;
import pl.restaurant.language.Language;
import pl.restaurant.language.LocaleRequestLanguage;
import pl.restaurant.language.RequestLanguage;

@AutoConfiguration(before = WebMvcAutoConfiguration.class)
public class LanguageAutoConfiguration {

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
}
