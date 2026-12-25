package pl.restaurant.employeeservice.business.utility;

import lombok.experimental.UtilityClass;
import org.passay.data.CharacterData;
import org.passay.data.EnglishCharacterData;
import org.passay.data.PolishCharacterData;
import org.passay.generate.PasswordGenerator;
import org.passay.rule.CharacterRule;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@UtilityClass
public class CredentialsGenerator {
    // Keycloak refuses usernames with letters of other scripts, spaces and apostrophes
    private final Pattern LATIN = Pattern.compile("[\\p{IsLatin}\\p{IsCommon}]+");
    private final Pattern NAME_JOINER = Pattern.compile("[ '’]");
    private final String NON_LATIN_LOGIN = "employee";
    private final int PASSWORD_LENGTH = 10;
    private final List<CharacterRule> PASSWORD_RULES = List.of(
            new CharacterRule(new SpecialCharacters(), 1),
            new CharacterRule(PolishCharacterData.LowerCase, 5),
            new CharacterRule(PolishCharacterData.UpperCase, 1),
            new CharacterRule(EnglishCharacterData.Digit, 3));

    public String generatePassword() {
        return new PasswordGenerator(PASSWORD_LENGTH, PASSWORD_RULES).generate().toString();
    }

    public String generateUsername(String name, Long id) {
        String composedName = NAME_JOINER.matcher(Normalizer.normalize(name, Normalizer.Form.NFC)).replaceAll("-");
        String loginName = LATIN.matcher(composedName).matches() ? composedName.toLowerCase(Locale.ROOT) : NON_LATIN_LOGIN;
        return loginName + "-" + id;
    }

    public Long employeeId(String username) {
        return Long.valueOf(username.substring(username.lastIndexOf('-') + 1));
    }

    private record SpecialCharacters() implements CharacterData {
        @Override
        public String getErrorCode() {
            return "INSUFFICIENT_SPECIAL";
        }

        @Override
        public String getCharacters() {
            return "!@#$%^&*()_+";
        }
    }
}
