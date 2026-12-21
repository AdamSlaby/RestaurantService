package pl.restaurant.logging.check;

import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.beans.factory.annotation.AnnotatedBeanDefinition;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.util.ClassUtils;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.Sensitive;

import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.lang.reflect.RecordComponent;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;

public final class SensitiveFieldsCheck {
    private static final List<String> FRAGMENTS = List.of("mail", "phone", "address", "street", "city", "postcode",
            "pesel", "password", "token", "secret", "account", "salary", "username");
    private static final Set<String> WORDS = Set.of("ip", "nip", "card", "house", "flat", "user");

    private final List<String> packages;
    private final Set<String> allowed = new HashSet<>();

    private SensitiveFieldsCheck(List<String> packages) {
        this.packages = packages;
    }

    public static SensitiveFieldsCheck inPackages(String... basePackages) {
        return new SensitiveFieldsCheck(List.of(basePackages));
    }

    public SensitiveFieldsCheck allowing(Class<?> type, String... fields) {
        for (String field : fields) {
            allowed.add(type.getName() + "." + field);
        }
        return this;
    }

    public void assertMaskedBy(PayloadLoggingPolicy policy) {
        Set<String> unmasked = new TreeSet<>();
        for (Class<?> type : types()) {
            for (Field field : type.getDeclaredFields()) {
                if (Modifier.isStatic(field.getModifiers()) || field.isSynthetic()) {
                    continue;
                }
                String name = field.getName();
                if (looksPersonal(name) && !policy.fieldsToMask().contains(name) && !annotated(type, field)
                        && !allowed.contains(type.getName() + "." + name)) {
                    unmasked.add(type.getName() + "." + name);
                }
            }
        }
        if (!unmasked.isEmpty()) {
            throw new AssertionError("Fields that look personal but are neither masked nor allowed: " + unmasked);
        }
    }

    static boolean looksPersonal(String fieldName) {
        for (String word : words(fieldName)) {
            if (WORDS.contains(word) || FRAGMENTS.stream().anyMatch(word::contains)) {
                return true;
            }
        }
        return false;
    }

    private static List<String> words(String name) {
        String spaced = name.replaceAll("([a-z0-9])([A-Z])", "$1 $2").replace('_', ' ');
        return Arrays.stream(spaced.toLowerCase(Locale.ROOT).split(" ")).filter(word -> !word.isEmpty()).toList();
    }

    private static boolean annotated(Class<?> type, Field field) {
        if (field.isAnnotationPresent(Sensitive.class)) {
            return true;
        }
        if (type.isRecord()) {
            for (RecordComponent component : type.getRecordComponents()) {
                if (component.getName().equals(field.getName()) && component.isAnnotationPresent(Sensitive.class)) {
                    return true;
                }
            }
        }
        return false;
    }

    private static boolean isBuilder(Class<?> type) {
        Class<?> built = type.getEnclosingClass();
        return built != null && type.getSimpleName().equals(built.getSimpleName() + "Builder")
                && Arrays.stream(built.getDeclaredMethods()).anyMatch(method -> method.getReturnType() == type);
    }

    private List<Class<?>> types() {
        ClassPathScanningCandidateComponentProvider scanner = new ClassPathScanningCandidateComponentProvider(false) {
            @Override
            protected boolean isCandidateComponent(AnnotatedBeanDefinition definition) {
                return definition.getMetadata().isIndependent() && !definition.getMetadata().isInterface()
                        && !definition.getMetadata().isAnnotation();
            }
        };
        scanner.addIncludeFilter((reader, factory) -> true);
        List<Class<?>> types = new ArrayList<>();
        for (String basePackage : packages) {
            for (BeanDefinition definition : scanner.findCandidateComponents(basePackage)) {
                Class<?> type = ClassUtils.resolveClassName(definition.getBeanClassName(), getClass().getClassLoader());
                if (!type.isEnum() && !isBuilder(type)) {
                    types.add(type);
                }
            }
        }
        if (types.isEmpty()) {
            throw new AssertionError("No types found in " + packages);
        }
        return types;
    }
}
