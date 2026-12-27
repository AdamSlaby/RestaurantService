package pl.restaurant.menuservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.filestorage.ImageStore;
import pl.restaurant.language.Language;
import pl.restaurant.language.RequestLanguage;
import pl.restaurant.menuservice.api.mapper.TypeMapper;
import pl.restaurant.menuservice.api.request.TypeNames;
import pl.restaurant.menuservice.api.response.Type;
import pl.restaurant.menuservice.business.exception.type.TypeAlreadyExistsException;
import pl.restaurant.menuservice.business.exception.type.TypeNotFoundException;
import pl.restaurant.menuservice.business.exception.type.TypeOrderOutdatedException;
import pl.restaurant.menuservice.data.entity.TypeEntity;
import pl.restaurant.menuservice.data.repository.TypeRepo;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class TypeServiceImpl implements TypeService {
    private static final String DEFAULT_IMAGE = "type-default.jpg";

    private TypeRepo typeRepo;
    private RequestLanguage requestLanguage;
    private MenuService menuService;
    private UploadedImages uploadedImages;
    private ImageStore imageStore;
    private FileStoragePolicy fileStoragePolicy;

    @Override
    public List<Type> getAllTypes() {
        return shown(typeRepo.findAllByOrderByDisplayOrderAscTypeIdAsc());
    }

    @Override
    @Transactional
    public Type addType(TypeNames names) {
        requireFreeNames(names, null);
        return saved(new TypeEntity(names.names(), DEFAULT_IMAGE, typeRepo.findLastDisplayOrder() + 1));
    }

    @Override
    @Transactional
    public Type updateType(Integer typeId, TypeNames names) {
        TypeEntity type = existing(typeId);
        requireFreeNames(names, typeId);
        type.rename(names.names());
        return saved(type);
    }

    @Override
    @Transactional
    public Type updateTypeImage(Integer typeId, MultipartFile image) {
        TypeEntity type = existing(typeId);
        String imageKey = uploadedImages.store(image);
        imageStore.deleteAfterCommit(type.getImageKey());
        type.setImageKey(imageKey);
        return saved(type);
    }

    @Override
    @Transactional
    public List<Type> orderTypes(List<Integer> typeIds) {
        Map<Integer, TypeEntity> types = typeRepo.findAllByOrderByDisplayOrderAscTypeIdAsc().stream()
                .collect(Collectors.toMap(TypeEntity::getTypeId, Function.identity()));
        if (typeIds.size() != types.size() || !new HashSet<>(typeIds).equals(types.keySet())) {
            throw new TypeOrderOutdatedException();
        }
        List<TypeEntity> ordered = typeIds.stream().map(types::get).toList();
        for (int i = 0; i < ordered.size(); i++) {
            ordered.get(i).setDisplayOrder(i + 1);
        }
        return shown(ordered);
    }

    private TypeEntity existing(Integer typeId) {
        return typeRepo.findById(typeId)
                .orElseThrow(TypeNotFoundException::new);
    }

    private Type saved(TypeEntity type) {
        return shown(List.of(typeRepo.save(type))).getFirst();
    }

    private List<Type> shown(List<TypeEntity> types) {
        Set<Integer> onMenu = menuService.getTypeIdsOnMenu();
        return types.stream()
                .map(type -> TypeMapper.mapDataToObject(type, requestLanguage.current(),
                        fileStoragePolicy.publicUrl(type.getImageKey()), onMenu.contains(type.getTypeId())))
                .toList();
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
