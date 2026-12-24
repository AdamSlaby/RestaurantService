package pl.restaurant.menuservice.data.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pl.restaurant.menuservice.data.entity.UnitEntity;

import java.util.List;
import java.util.Optional;

public interface UnitRepo extends JpaRepository<UnitEntity, Integer> {
    List<UnitEntity> findAllByOrderByUnitId();

    Optional<UnitEntity> findByCode(String code);
}
