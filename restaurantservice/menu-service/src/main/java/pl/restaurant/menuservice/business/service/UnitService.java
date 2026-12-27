package pl.restaurant.menuservice.business.service;

import pl.restaurant.menuservice.api.response.Unit;
import pl.restaurant.menuservice.data.entity.UnitEntity;

import java.util.List;
import java.util.Map;

public interface UnitService {
    List<Unit> getAllUnits();

    Map<String, String> getUnitNames();

    UnitEntity getUnit(Integer unitId, int index);
}
