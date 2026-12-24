package pl.restaurant.dictionary;

import org.springframework.context.i18n.LocaleContext;
import org.springframework.context.i18n.LocaleContextHolder;

import java.util.Locale;

public class LocaleRequestLanguage implements RequestLanguage {
    @Override
    public Language current() {
        LocaleContext context = LocaleContextHolder.getLocaleContext();
        Locale locale = context == null ? null : context.getLocale();
        return locale == null ? Language.DEFAULT : Language.of(locale);
    }
}
