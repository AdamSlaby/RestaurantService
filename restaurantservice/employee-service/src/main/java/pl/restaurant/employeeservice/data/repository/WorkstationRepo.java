package pl.restaurant.employeeservice.data.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;

import java.util.List;

public interface WorkstationRepo extends JpaRepository<WorkstationEntity, Integer> {
    List<WorkstationEntity> findAllByOrderByWorkstationId();

    boolean existsByWorkstationIdAndCode(Integer workstationId, String code);
}
