package pl.restaurant.menuservice.data.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pl.restaurant.language.Language;
import pl.restaurant.menuservice.data.entity.TypeEntity;

import java.util.List;
import java.util.Optional;

public interface TypeRepo extends JpaRepository<TypeEntity, Integer> {
    @EntityGraph(attributePaths = "names")
    List<TypeEntity> findAllByOrderByDisplayOrderAscTypeIdAsc();

    @Query("select coalesce(max(t.displayOrder), 0) from TypeEntity t")
    int findLastDisplayOrder();

    @Query("""
            select t from TypeEntity t join t.names name
            where key(name) = :language and value(name) = :name
            """)
    Optional<TypeEntity> findByName(@Param("language") Language language, @Param("name") String name);
}
