package pl.restaurant.menuservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.restaurant.dictionary.Language;
import pl.restaurant.dictionary.RequestLanguage;
import pl.restaurant.menuservice.api.mapper.TypeMapper;
import pl.restaurant.menuservice.api.request.TypeNames;
import pl.restaurant.menuservice.api.response.Type;
import pl.restaurant.menuservice.business.exception.type.TypeAlreadyExistsException;
import pl.restaurant.menuservice.business.exception.type.TypeNotFoundException;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.repository.TypeRepo;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
@AllArgsConstructor
public class TypeServiceImpl implements TypeService {
    private TypeRepo typeRepo;
    private RequestLanguage requestLanguage;

    @Override
    public List<Type> getAllTypes() {
        return typeRepo.findAllByOrderByTypeId().stream()
                .map(type -> TypeMapper.mapDataToObject(type, requestLanguage.current()))
                .toList();
    }

    @Override
    @Transactional
    public Type addType(TypeNames names) {
        requireFreeNames(names, null);
        return saved(new TypeEntity(names.names()));
    }

    @Override
    @Transactional
    public Type updateType(Integer typeId, TypeNames names) {
        TypeEntity type = typeRepo.findById(typeId)
                .orElseThrow(TypeNotFoundException::new);
        requireFreeNames(names, typeId);
        type.rename(names.names());
        return saved(type);
    }

    private Type saved(TypeEntity type) {
        return TypeMapper.mapDataToObject(typeRepo.save(type), requestLanguage.current());
    }

    private void requireFreeNames(TypeNames names, Integer typeId) {
        names.names().forEach((language, name) -> requireFree(language, name, typeId));
    }

    private void requireFree(Language language, String name, Integer typeId) {
        Optional<TypeEntity> named = typeRepo.findByName(language, name);
        if (named.isPresent() && !Objects.equals(named.get().getTypeId(), typeId)) {
            throw new TypeAlreadyExistsException("names[%s]".formatted(language));
        }
    }
}
