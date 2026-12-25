package pl.restaurant.employeeservice.business.utility;

import lombok.experimental.UtilityClass;
import org.passay.CharacterData;
import org.passay.CharacterRule;
import org.passay.EnglishCharacterData;
import org.passay.PasswordGenerator;
import org.passay.PolishCharacterData;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

import static org.passay.DigestDictionaryRule.ERROR_CODE;

@UtilityClass
public class CredentialsGenerator {
    // Keycloak refuses usernames with letters of other scripts, spaces and apostrophes
    private final Pattern LATIN = Pattern.compile("[\\p{IsLatin}\\p{IsCommon}]+");
    private final Pattern NAME_JOINER = Pattern.compile("[ '’]");
    private final String NON_LATIN_LOGIN = "employee";

    public String generatePassword() {
        PasswordGenerator generator = new PasswordGenerator();
        CharacterData lowerCaseChars = PolishCharacterData.LowerCase;
        CharacterRule lowerCaseRule = new CharacterRule(lowerCaseChars);
        lowerCaseRule.setNumberOfCharacters(5);

        CharacterData upperCaseChars = PolishCharacterData.UpperCase;
        CharacterRule upperCaseRule = new CharacterRule(upperCaseChars);
        upperCaseRule.setNumberOfCharacters(1);

        EnglishCharacterData digitChars = EnglishCharacterData.Digit;
        CharacterRule digitRule = new CharacterRule(digitChars);
        digitRule.setNumberOfCharacters(3);

        CharacterData specialChars = new CharacterData() {
            public String getErrorCode() {
                return ERROR_CODE;
            }

            public String getCharacters() {
                return "!@#$%^&*()_+";
            }
        };
        CharacterRule splCharRule = new CharacterRule(specialChars);
        splCharRule.setNumberOfCharacters(1);

        return generator.generatePassword(10, List.of(splCharRule, lowerCaseRule, upperCaseRule, digitRule));
    }

    public String generateUsername(String name, Long id) {
        String composedName = NAME_JOINER.matcher(Normalizer.normalize(name, Normalizer.Form.NFC)).replaceAll("-");
        String loginName = LATIN.matcher(composedName).matches() ? composedName.toLowerCase(Locale.ROOT) : NON_LATIN_LOGIN;
        return loginName + "-" + id;
    }

    public Long employeeId(String username) {
        return Long.valueOf(username.substring(username.lastIndexOf('-') + 1));
    }
}
