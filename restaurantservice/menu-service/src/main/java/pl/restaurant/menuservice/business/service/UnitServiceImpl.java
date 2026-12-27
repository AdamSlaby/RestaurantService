package pl.restaurant.menuservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import pl.restaurant.dictionary.Dictionaries;
import pl.restaurant.menuservice.api.response.Unit;
import pl.restaurant.menuservice.business.exception.UnitNotFoundException;
import pl.restaurant.menuservice.data.entity.UnitEntity;
import pl.restaurant.menuservice.data.repository.UnitRepo;

import java.util.List;
import java.util.Map;

@Service
@AllArgsConstructor
public class UnitServiceImpl implements UnitService {
    private static final String UNITS = "unit";

    private UnitRepo unitRepo;
    private Dictionaries dictionaries;

    @Override
    public List<Unit> getAllUnits() {
        Map<String, String> names = getUnitNames();
        return unitRepo.findAllByOrderByUnitId().stream()
                .map(unit -> new Unit(unit.getUnitId(), unit.getCode(), names.get(unit.getCode())))
                .toList();
    }

    @Override
    public Map<String, String> getUnitNames() {
        return dictionaries.texts(UNITS);
    }

    @Override
    public UnitEntity getUnit(Integer unitId, int index) {
        return unitRepo.findById(unitId)
                .orElseThrow(() -> new UnitNotFoundException(index));
    }
}
