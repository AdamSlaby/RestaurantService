package pl.restaurant.menuservice.data.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pl.restaurant.menuservice.data.entity.TypeEntity;

import java.util.List;
import java.util.Optional;

public interface TypeRepo extends JpaRepository<TypeEntity, Integer> {
    List<TypeEntity> findAllByOrderByTypeId();

    Optional<TypeEntity> findByNamePl(String namePl);

    Optional<TypeEntity> findByNameEn(String nameEn);
}
