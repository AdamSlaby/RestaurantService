package pl.restaurant.supplyservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import pl.restaurant.dictionary.Dictionaries;
import pl.restaurant.supplyservice.api.response.Unit;
import pl.restaurant.supplyservice.business.exception.UnitNotFoundException;
import pl.restaurant.supplyservice.data.entity.UnitEntity;
import pl.restaurant.supplyservice.data.repository.UnitRepo;

import java.util.List;
import java.util.Map;

@Service
@AllArgsConstructor
public class UnitServiceImpl implements UnitService {
    private static final String UNITS = "unit";

    private UnitRepo unitRepo;
    private Dictionaries dictionaries;

    @Override
    public boolean validateUnitIds(List<Integer> unitIds) {
        return unitRepo.existsAllByUnitIdIn(unitIds);
    }

    @Override
    public UnitEntity getUnit(Integer unitId, String fieldName) {
        return unitRepo.findById(unitId)
                .orElseThrow(() -> new UnitNotFoundException(fieldName));
    }

    @Override
    public UnitEntity getUnit(String code) {
        return unitRepo.findByCode(code)
                .orElseThrow(UnitNotFoundException::new);
    }

    @Override
    public List<Unit> getAllUnits() {
        Map<String, String> names = dictionaries.texts(UNITS);
        return unitRepo.findAllByOrderByUnitId().stream()
                .map(unit -> new Unit(unit.getUnitId(), unit.getCode(), names.get(unit.getCode())))
                .toList();
    }
}
