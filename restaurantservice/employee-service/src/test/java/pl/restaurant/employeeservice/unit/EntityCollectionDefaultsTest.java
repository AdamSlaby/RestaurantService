package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.Test;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.ScheduleEntity;

import static org.assertj.core.api.Assertions.assertThat;

public class EntityCollectionDefaultsTest {

    @Test
    public void employeeBuiltWithBuilderStartsWithEmptySchedules() {
        EmployeeEntity employee = EmployeeEntity.builder().name("Marek").build();

        assertThat(employee.getSchedules()).isNotNull().isEmpty();
        employee.getSchedules().add(new ScheduleEntity());
    }

    @Test
    public void employeeCreatedWithConstructorStartsWithEmptySchedules() {
        assertThat(new EmployeeEntity().getSchedules()).isNotNull().isEmpty();
    }
}
