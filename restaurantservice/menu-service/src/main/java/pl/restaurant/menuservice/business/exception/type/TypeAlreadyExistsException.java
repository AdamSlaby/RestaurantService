package pl.restaurant.menuservice.business.exception.type;

import lombok.Getter;

@Getter
public class TypeAlreadyExistsException extends RuntimeException {
    private final String fieldName;

    public TypeAlreadyExistsException(String fieldName) {
        super("errors.dishType.nameTaken");
        this.fieldName = fieldName;
    }
}
