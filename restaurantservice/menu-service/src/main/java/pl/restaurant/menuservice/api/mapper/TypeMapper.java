package pl.restaurant.menuservice.api.mapper;

import lombok.experimental.UtilityClass;
import pl.restaurant.dictionary.Language;
import pl.restaurant.menuservice.api.response.Type;
import pl.restaurant.menuservice.data.entity.TypeEntity;

@UtilityClass
public class TypeMapper {
    public static Type mapDataToObject(TypeEntity type, Language language) {
        return new Type(type.getTypeId(), type.getName(language), type.getNamePl(), type.getNameEn());
    }
}
