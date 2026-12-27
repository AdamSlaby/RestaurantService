package pl.restaurant.menuservice.data.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pl.restaurant.menuservice.data.entity.MenuEntity;
import pl.restaurant.menuservice.data.entity.Season;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface MenuRepo extends JpaRepository<MenuEntity, Integer> {
    @EntityGraph(attributePaths = {"meals", "meals.type", "meals.ingredients", "meals.ingredients.ingredient"})
    Optional<MenuEntity> getBySeason(Season season);

    @EntityGraph(attributePaths = {"meals", "meals.type"})
    List<MenuEntity> findAllBy();

    @EntityGraph(attributePaths = {"meals"})
    Optional<MenuEntity> getByMenuId(Integer menuId);

    @Query("select distinct meal.type.typeId from MenuEntity menu join menu.meals meal where menu.season = :season")
    Set<Integer> findTypeIdsBySeason(@Param("season") Season season);
}
