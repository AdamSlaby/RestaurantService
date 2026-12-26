package pl.restaurant.mailservice.unit;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.core.io.support.PropertiesLoaderUtils;
import pl.restaurant.language.Language;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;

class MailTextsTest {
    @ParameterizedTest
    @EnumSource
    void everyLanguageHasTheSameTexts(Language language) throws IOException {
        Properties defaults = texts("messages.properties");
        String file = language == Language.DEFAULT ? "messages.properties" : "messages_" + language.locale() + ".properties";

        assertThat(texts(file).stringPropertyNames()).isEqualTo(defaults.stringPropertyNames()).isNotEmpty();
        assertThat(texts(file).values()).noneMatch(text -> text.toString().isBlank());
    }

    private static Properties texts(String file) throws IOException {
        return PropertiesLoaderUtils.loadProperties(new EncodedResource(new ClassPathResource(file), StandardCharsets.UTF_8));
    }
}
