package pl.restaurant.employeeservice.integration;

import org.instancio.Instancio;
import org.instancio.settings.Keys;
import jakarta.persistence.GeneratedValue;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.dictionary.autoconfigure.DictionaryAutoConfiguration;
import pl.restaurant.employeeservice.api.response.EmployeeShortInfo;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.language.Language;
import pl.restaurant.language.autoconfigure.LanguageAutoConfiguration;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.instancio.Select.fields;

@DataJpaTest
@ImportAutoConfiguration({LanguageAutoConfiguration.class, DictionaryAutoConfiguration.class})
@ActiveProfiles("test")
public class EmployeeRepoTest extends PostgresTest {
    private long seed;
    @Autowired
    private EmployeeRepo repo;

    @Autowired
    private WorkstationRepo workstationRepo;

    private Long employeeId;
    private Integer workstationId;


    @BeforeEach
    public void setUp() {
        EmployeeEntity employee = repo.save(getEmployee(1, true, "Kowalski"));
        this.employeeId = employee.getEmployeeId();
        this.workstationId = employee.getWorkstation().getWorkstationId();
        repo.save(getEmployee(1, false, "Marciniak"));
        repo.save(getEmployee(2, true, "Kowalski"));
    }

    @Test
    public void getEmployeesByEmployeeIdSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        //when
        Page<EmployeeShortInfo> page = repo
                .getEmployees(1L, employeeId, true, null, null, Language.PL, pageable);
        //then
        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent().get(0).getSurname()).isEqualTo("Kowalski");
    }

    @Test
    public void getEmployeesByRestaurantIdSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        //when
        Page<EmployeeShortInfo> page = repo
                .getEmployees(1L, null, null, null, null, Language.PL, pageable);
        //then
        assertThat(page.getTotalElements()).isEqualTo(2);
    }

    @Test
    public void getEmployeesByActiveSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        //when
        Page<EmployeeShortInfo> page = repo
                .getEmployees(null, null, false, null, null, Language.PL, pageable);
        //then
        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent().get(0).getSurname()).isEqualTo("Marciniak");
    }

    @Test
    public void getEmployeesByWorkstationIdSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        //when
        Page<EmployeeShortInfo> page = repo
                .getEmployees(null, null, null, null, this.workstationId, Language.PL, pageable);
        //then
        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent().get(0).getSurname()).isEqualTo("Kowalski");
    }

    @Test
    public void getEmployeesByAllPropertiesSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        //when
        Page<EmployeeShortInfo> page = repo
                .getEmployees(1L, employeeId, true, "Kowalski", this.workstationId, Language.PL, pageable);
        //then
        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent().get(0).getSurname()).isEqualTo("Kowalski");
    }

    @Test
    public void getEmptyListOfEmployeesByAllPropertiesSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        //when
        Page<EmployeeShortInfo> page = repo
                .getEmployees(1L, employeeId, true, "Mirkowiak", this.workstationId, Language.PL, pageable);
        //then
        assertThat(page.getTotalElements()).isEqualTo(0);
    }

    @Test
    void employeesAreSortedByTheirWorkstationsTextInTheGivenLanguage() {
        repo.deleteAll();
        for (String code : List.of("COOK", "HEAD_CHEF", "RECEPTIONIST")) {
            EmployeeEntity employee = getEmployee(1, true, code);
            employee.setWorkstation(workstationRepo.findAll().stream()
                    .filter(workstation -> workstation.getCode().equals(code)).findFirst().orElseThrow());
            repo.save(employee);
        }
        Pageable byWorkstation = PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "w.text"));

        assertThat(repo.getEmployees(null, null, null, null, null, Language.PL, byWorkstation))
                .extracting(EmployeeShortInfo::getSurname).containsExactly("HEAD_CHEF", "RECEPTIONIST", "COOK");
        assertThat(repo.getEmployees(null, null, null, null, null, Language.EN, byWorkstation))
                .extracting(EmployeeShortInfo::getSurname).containsExactly("RECEPTIONIST", "HEAD_CHEF", "COOK");
    }

    private EmployeeEntity getEmployee(long restaurantId, boolean active, String surname) {
        EmployeeEntity employee = random(EmployeeEntity.class);
        employee.setRestaurantId(restaurantId);
        employee.setActive(active);
        employee.setSchedules(new HashSet<>());
        employee.setSurname(surname);
        employee.setSalary(BigDecimal.valueOf(100.00));
        employee.getWorkstation().setEmployees(null);
        employee.getWorkstation().setCode(surname + restaurantId);
        WorkstationEntity workstation = workstationRepo.save(employee.getWorkstation());
        employee.setWorkstation(workstation);
        employee.getAddress().setEmployee(null);
        return employee;
    }

    private <T> T random(Class<T> type) {
        return Instancio.of(type)
                .withSetting(Keys.STRING_MIN_LENGTH, 3).withSetting(Keys.STRING_MAX_LENGTH, 3)
                .withSetting(Keys.COLLECTION_MIN_SIZE, 1).withSetting(Keys.COLLECTION_MAX_SIZE, 1)
                .ignore(fields().annotated(GeneratedValue.class))
                .withSeed(seed++)
                .create();
    }
}
