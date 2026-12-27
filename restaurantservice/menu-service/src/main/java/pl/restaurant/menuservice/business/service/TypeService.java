package pl.restaurant.menuservice.business.service;

import org.springframework.web.multipart.MultipartFile;
import pl.restaurant.menuservice.api.request.TypeNames;
import pl.restaurant.menuservice.api.response.Type;

import java.util.List;

public interface TypeService {
    List<Type> getAllTypes();

    Type addType(TypeNames names);

    Type updateType(Integer typeId, TypeNames names);

    Type updateTypeImage(Integer typeId, MultipartFile image);

    /** Puts the types in the order of the ids, which must name every type once. */
    List<Type> orderTypes(List<Integer> typeIds);
}
