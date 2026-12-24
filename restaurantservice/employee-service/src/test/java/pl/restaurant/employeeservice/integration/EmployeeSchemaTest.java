package pl.restaurant.employeeservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.employeeservice.api.mapper.AddressMapper;
import pl.restaurant.employeeservice.api.mapper.EmployeeMapper;
import pl.restaurant.employeeservice.api.request.Address;
import pl.restaurant.employeeservice.api.request.Employee;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.ScheduleEntity;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.ScheduleRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class EmployeeSchemaTest extends PostgresTest {
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private WorkstationRepo workstationRepo;

    @Autowired
    private EmployeeRepo employeeRepo;

    @Autowired
    private ScheduleRepo scheduleRepo;

    @Test
    void theMigrationsCreateTheEmployeeSchemaThatTheEntitiesExpect() {
        assertThat(jdbcTemplate.queryForList(
                "select table_name from information_schema.tables where table_schema = 'employee' order by table_name",
                String.class)).containsExactly("address", "dictionary", "employee", "flyway_schema_history", "schedule", "workstation");
        assertThat(jdbcTemplate.queryForList(
                "select version from employee.flyway_schema_history where success and version is not null order by installed_rank",
                String.class)).containsExactly("1", "2", "3");
    }

    @Test
    void theSeedHoldsTheTenWorkstationsAndNewOnesGetTheNextId() {
        assertThat(jdbcTemplate.queryForList(
                """
                        select workstation_id || ' ' || pl.text || ' / ' || en.text
                        from employee.workstation w
                        join employee.dictionary pl on pl.dictionary = 'workstation' and pl.code = w.code and pl.language = 'PL'
                        join employee.dictionary en on en.dictionary = 'workstation' and en.code = w.code and en.language = 'EN'
                        order by workstation_id
                        """, String.class))
                .containsExactly("1 Szef kuchni / Head chef", "2 Menedżer / Manager", "3 Administrator / Administrator",
                        "4 Zastępca szefa kuchni / Deputy head chef", "5 Kucharz / Cook", "6 Asystent kucharzy / Kitchen assistant",
                        "7 Zespół sprzątający / Cleaning staff", "8 Kelner / Waiter", "9 Recepcjonista / Receptionist",
                        "10 Kierownik kuchni / Kitchen manager");
        WorkstationEntity extra = new WorkstationEntity();
        extra.setCode("SOMMELIER");
        WorkstationEntity saved = workstationRepo.save(extra);

        assertThat(saved.getWorkstationId()).isEqualTo(11);
        workstationRepo.delete(saved);
    }

    @Test
    void shiftsAndDatesAreStoredAndReadBackUnchanged() {
        WorkstationEntity workstation = workstationRepo.findById(5).orElseThrow();
        Employee employee = Employee.builder()
                .restaurantId(1L).name("Marek").surname("Kowalski").phoneNr("300 300 300")
                .pesel("06222157267").accountNr("72109024025463152737292491").salary(BigDecimal.valueOf(3000))
                .active(true).employmentDate(LocalDate.parse("2026-01-01"))
                .address(new Address("Kraków", "Długa", "2", "3", "30-001"))
                .workstationId(workstation.getWorkstationId())
                .build();
        EmployeeEntity saved = employeeRepo.save(EmployeeMapper.mapObjectToData(employee,
                AddressMapper.mapObjectToData(employee.getAddress()), workstation));
        ScheduleEntity shift = scheduleRepo.save(ScheduleEntity.builder().employee(saved)
                .startShift(LocalDateTime.parse("2026-03-29T01:30:00")).endShift(LocalDateTime.parse("2026-03-29T09:30:00"))
                .build());

        assertThat(scheduleRepo.findById(shift.getScheduleId()).orElseThrow().getStartShift())
                .isEqualTo(LocalDateTime.parse("2026-03-29T01:30:00"));
        assertThat(jdbcTemplate.queryForObject("select start_shift::text from employee.schedule where schedule_id = ?",
                String.class, shift.getScheduleId())).isEqualTo("2026-03-29 01:30:00");
        assertThat(jdbcTemplate.queryForObject("select employment_date::text from employee.employee where employee_id = ?",
                String.class, saved.getEmployeeId())).isEqualTo("2026-01-01");
        scheduleRepo.deleteAll();
        employeeRepo.deleteAll();
    }
}
