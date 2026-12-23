package pl.restaurant.logging.masking;

import pl.restaurant.logging.Sensitive;
import tools.jackson.core.JsonGenerator;
import tools.jackson.databind.BeanDescription;
import tools.jackson.databind.SerializationConfig;
import tools.jackson.databind.SerializationContext;
import tools.jackson.databind.ValueSerializer;
import tools.jackson.databind.module.SimpleModule;
import tools.jackson.databind.ser.BeanPropertyWriter;
import tools.jackson.databind.ser.ValueSerializerModifier;

import java.util.List;
import java.util.Set;

final class MaskingModule extends SimpleModule {
    private static final ValueSerializer<Object> MASK = new ValueSerializer<>() {
        @Override
        public void serialize(Object value, JsonGenerator generator, SerializationContext context) {
            generator.writeString(PayloadMasker.MASK);
        }
    };

    MaskingModule(Set<String> fieldNames) {
        super("MaskingModule");
        Set<String> names = Set.copyOf(fieldNames);
        setSerializerModifier(new ValueSerializerModifier() {
            @Override
            public List<BeanPropertyWriter> changeProperties(SerializationConfig config,
                                                             BeanDescription.Supplier description,
                                                             List<BeanPropertyWriter> properties) {
                for (BeanPropertyWriter property : properties) {
                    if (names.contains(property.getName()) || property.getAnnotation(Sensitive.class) != null) {
                        property.assignSerializer(MASK);
                    }
                }
                return properties;
            }
        });
    }
}
