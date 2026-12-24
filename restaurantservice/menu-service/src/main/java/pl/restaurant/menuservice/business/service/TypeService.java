package pl.restaurant.menuservice.business.service;

import pl.restaurant.menuservice.api.request.TypeNames;
import pl.restaurant.menuservice.api.response.Type;

import java.util.List;

public interface TypeService {
    List<Type> getAllTypes();

    Type addType(TypeNames names);

    Type updateType(Integer typeId, TypeNames names);
}
