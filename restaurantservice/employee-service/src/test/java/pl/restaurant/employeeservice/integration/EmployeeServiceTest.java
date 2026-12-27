package pl.restaurant.employeeservice.integration;

import pl.restaurant.employeeservice.api.response.OwnProfile;
import pl.restaurant.security.Role;
import org.instancio.Instancio;
import org.instancio.settings.Keys;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.employeeservice.api.mapper.AddressMapper;
import pl.restaurant.employeeservice.api.mapper.EmployeeMapper;
import pl.restaurant.employeeservice.api.request.Address;
import pl.restaurant.employeeservice.api.request.Credentials;
import pl.restaurant.employeeservice.api.request.Employee;
import pl.restaurant.employeeservice.api.request.Schedule;
import pl.restaurant.employeeservice.business.exception.EmployeeNotFoundException;
import pl.restaurant.employeeservice.business.exception.InvalidPeselException;
import pl.restaurant.employeeservice.business.exception.ScheduleNotFoundException;
import pl.restaurant.employeeservice.business.service.AdministratorAccess;
import pl.restaurant.employeeservice.business.service.EmployeeService;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountClient;
import pl.restaurant.employeeservice.business.service.RestaurantServiceClient;
import pl.restaurant.employeeservice.data.entity.AddressEntity;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.ScheduleEntity;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.AddressRepo;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.ScheduleRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.time.BusinessTime;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
public class EmployeeServiceTest extends PostgresTest {
    private long seed;
    @Autowired
    private EmployeeService employeeService;

    @Autowired
    private EmployeeRepo employeeRepo;

    @Autowired
    private AddressRepo addressRepo;

    @Autowired
    private ScheduleRepo scheduleRepo;

    @Autowired
    private WorkstationRepo workstationRepo;

    @Autowired
    private BusinessTime businessTime;

    @MockitoBean
    private KeycloakAccountClient keycloakAccountClient;

    @MockitoBean
    private RestaurantServiceClient client;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @MockitoBean
    private AdministratorAccess administratorAccess;

    @AfterEach
    public void clear() {
        employeeRepo.deleteAll();
    }

    @Test
    public void addOrdinaryEmployeeSuccess() {
        //given
        Employee employee = getEmployee("COOK");
        //when
        when(client.isRestaurantExist(any(Long.class))).thenReturn(true);
        Credentials credentials = employeeService.addEmployee(employee);
        List<EmployeeEntity> all = employeeRepo.findAll();
        //then
        assertNull(credentials.getUsername());
        assertThat(all).hasSize(1);
        assertThat(all.get(0).getPesel()).isEqualTo("06222157267");
    }

    @Test
    public void addOrdinaryEmployeeFailure() {
        //given
        Employee employee = getEmployee("ADMINISTRATOR");
        employee.setPesel("06222157266");
        //when
        when(client.isRestaurantExist(any(Long.class))).thenReturn(true);
        //then
        assertThrows(InvalidPeselException.class, () -> employeeService.addEmployee(employee));
    }

    @Test
    public void dismissEmployeeSuccess() {
        //given
        Employee employee = getEmployee("COOK");
        AddressEntity address = AddressMapper.mapObjectToData(employee.getAddress());
        WorkstationEntity workstation = workstationRepo.findById(employee.getWorkstationId()).get();
        Long employeeId = employeeRepo.save(EmployeeMapper.mapObjectToData(employee, address, workstation)).getEmployeeId();
        //when
        employeeService.dismissEmployee(employeeId);
        EmployeeEntity updatedEmployee = employeeRepo.findById(employeeId).get();
        //then
        assertNotNull(updatedEmployee);
        assertThat(updatedEmployee.getDismissalDate()).isEqualTo(businessTime.today());
        assertFalse(updatedEmployee.isActive());
    }

    @Test
    public void theOwnRestaurantIsFoundByTheUsername() {
        Employee employee = getEmployee("COOK");
        AddressEntity address = AddressMapper.mapObjectToData(employee.getAddress());
        WorkstationEntity workstation = workstationRepo.findById(employee.getWorkstationId()).get();
        EmployeeEntity saved = employeeRepo.save(EmployeeMapper.mapObjectToData(employee, address, workstation));

        assertThat(employeeService.getOwnRestaurantId("anna-maria-" + saved.getEmployeeId()))
                .isEqualTo(saved.getRestaurantId()).isNotNull();
        assertThat(employeeService.getOwnRestaurantId("anna-" + (saved.getEmployeeId() + 1))).isNull();
    }

    @Test
    public void theRestaurantOfAnEmployeeAndOfTheirShiftIsChecked() {
        Employee employee = getEmployee("COOK");
        AddressEntity address = AddressMapper.mapObjectToData(employee.getAddress());
        WorkstationEntity workstation = workstationRepo.findById(employee.getWorkstationId()).get();
        EmployeeEntity saved = employeeRepo.save(EmployeeMapper.mapObjectToData(employee, address, workstation));
        LocalDateTime start = businessTime.localNow().plusDays(1);
        Long shift = employeeService.addScheduleForEmployee(new Schedule(saved.getEmployeeId(), start, start.plusHours(8))).getId();

        assertThat(saved.getRestaurantId()).isNotNull();
        verify(restaurantAccess).check(saved.getRestaurantId());
        assertThrows(EmployeeNotFoundException.class, () -> employeeService.getEmployeeInfo(saved.getEmployeeId() + 1));
        assertThrows(ScheduleNotFoundException.class, () -> employeeService.removeEmployeeSchedule(shift + 1));
        clearInvocations(restaurantAccess);
        employeeService.removeEmployeeSchedule(shift);
        verify(restaurantAccess).check(saved.getRestaurantId());
    }

    @Test
    public void theOwnProfileIsFoundByTheUsername() {
        Employee employee = getEmployee("COOK");
        AddressEntity address = AddressMapper.mapObjectToData(employee.getAddress());
        WorkstationEntity workstation = workstationRepo.findById(employee.getWorkstationId()).get();
        EmployeeEntity saved = employeeRepo.save(EmployeeMapper.mapObjectToData(employee, address, workstation));

        assertThat(employeeService.getOwnProfile("anna-maria-" + saved.getEmployeeId(), Role.WAITER))
                .isEqualTo(new OwnProfile(saved.getEmployeeId(), saved.getName() + " " + saved.getSurname(), "waiter",
                        saved.getRestaurantId()));
    }

    @Test
    public void anAccountWithoutAnEmployeeHasNoOwnProfile() {
        assertThrows(EmployeeNotFoundException.class, () -> employeeService.getOwnProfile("anna-0", Role.WAITER));
    }

    @Test
    public void dismissEmployeeFailure() {
        //given
        //when
        //then
        assertThrows(EmployeeNotFoundException.class, () -> employeeService.dismissEmployee(-1L));
    }

    @Test
    public void addScheduleForEmployeeSuccess() {
        //given
        Employee employee = getEmployee("COOK");
        AddressEntity address = AddressMapper.mapObjectToData(employee.getAddress());
        WorkstationEntity workstation = workstationRepo.findById(employee.getWorkstationId()).get();
        Long employeeId = employeeRepo.save(EmployeeMapper.mapObjectToData(employee, address, workstation)).getEmployeeId();
        Schedule schedule = getSchedule(employeeId);
        //when
        employeeService.addScheduleForEmployee(schedule);
        Optional<ScheduleEntity> employeeSchedule = scheduleRepo
                .getScheduleByDateAndEmployeeId(schedule.getStartShift(), schedule.getEndShift(), schedule.getEmployeeId());
        //then
        assertTrue(employeeSchedule.isPresent());
        assertNotNull(employeeSchedule.get());
        assertEquals(schedule.getStartShift(), employeeSchedule.get().getStartShift());
    }

    @Test
    public void addScheduleForEmployeeFailure() {
        //given
        Schedule schedule = getSchedule(-1L);
        //when
        //then
        assertThrows(EmployeeNotFoundException.class, () -> employeeService.addScheduleForEmployee(schedule));
    }

    private Schedule getSchedule(Long employeeId) {
        return Schedule.builder()
                .employeeId(employeeId)
                .startShift(LocalDateTime.now().withHour(8).withMinute(0).withSecond(0).withNano(0))
                .endShift(LocalDateTime.now().withHour(16).withMinute(0).withSecond(0).withNano(0))
                .build();
    }

    private Employee getEmployee(String role) {
        return Employee.builder()
                .restaurantId(1L)
                .name("Marek")
                .surname("Kowalski")
                .workstationId(getWorkstationId(role))
                .phoneNr("300 300 300")
                .pesel("06222157267")
                .accountNr("72109024025463152737292491")
                .salary(BigDecimal.valueOf(3000))
                .active(true)
                .employmentDate(LocalDate.now())
                .dismissalDate(null)
                .address(getAddress())
                .build();
    }

    private Integer getWorkstationId(String role) {
        return seededWorkstation(role).getWorkstationId();
    }
    
    private Address getAddress() {
        return random(Address.class);
    }

    private <T> T random(Class<T> type) {
        return Instancio.of(type)
                .withSetting(Keys.STRING_MIN_LENGTH, 3).withSetting(Keys.STRING_MAX_LENGTH, 3)
                .withSetting(Keys.COLLECTION_MIN_SIZE, 1).withSetting(Keys.COLLECTION_MAX_SIZE, 1)
                .withSeed(seed++)
                .create();
    }

    private WorkstationEntity seededWorkstation(String code) {
        return workstationRepo.findAll().stream()
                .filter(workstation -> workstation.getCode().equals(code))
                .findFirst().orElseThrow();
    }
}
