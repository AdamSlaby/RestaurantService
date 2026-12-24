package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import pl.restaurant.dictionary.Language;
import pl.restaurant.employeeservice.api.request.Address;
import pl.restaurant.employeeservice.api.request.Credentials;
import pl.restaurant.employeeservice.api.request.Employee;
import pl.restaurant.employeeservice.api.response.KeycloakResponse;
import pl.restaurant.employeeservice.api.response.LoginResponse;
import pl.restaurant.employeeservice.business.service.EmployeeServiceImpl;
import pl.restaurant.employeeservice.business.service.LoginService;
import pl.restaurant.employeeservice.business.service.RestaurantServiceClient;
import pl.restaurant.employeeservice.business.service.client.keycloak.AccountDetails;
import pl.restaurant.employeeservice.business.service.client.keycloak.AccountSummary;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountClient;
import pl.restaurant.employeeservice.data.entity.AddressEntity;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.AddressRepo;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.ScheduleRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.time.BusinessTime;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class EmployeeKeycloakAccountsTest {
    private final EmployeeRepo employeeRepo = mock(EmployeeRepo.class);
    private final AddressRepo addressRepo = mock(AddressRepo.class);
    private final WorkstationRepo workstationRepo = mock(WorkstationRepo.class);
    private final RestaurantServiceClient restaurantServiceClient = mock(RestaurantServiceClient.class);
    private final LoginService loginService = mock(LoginService.class);
    private final KeycloakAccountClient accounts = mock(KeycloakAccountClient.class);
    private final EmployeeServiceImpl service = new EmployeeServiceImpl(employeeRepo, mock(ScheduleRepo.class),
            restaurantServiceClient, addressRepo, workstationRepo, loginService, accounts, mock(BusinessTime.class), () -> 10,
            () -> Language.PL);

    @ParameterizedTest
    @CsvSource({"ADMINISTRATOR, admin", "MANAGER, manager", "WAITER, waiter"})
    void aNewEmployeeOnAWorkstationThatSignsInGetsAnAccountWithItsRoleInEveryService(String workstation, String role) {
        givenWorkstation(5, workstation);
        when(restaurantServiceClient.isRestaurantExist(1L)).thenReturn(true);
        when(addressRepo.save(any(AddressEntity.class))).thenAnswer(call -> call.getArgument(0));
        when(employeeRepo.save(any(EmployeeEntity.class))).thenAnswer(call -> {
            EmployeeEntity saved = call.getArgument(0);
            saved.setEmployeeId(7L);
            return saved;
        });

        Credentials credentials = service.addEmployee(employee("Marek", 5));

        assertThat(credentials.getUsername()).isEqualTo("marek-7");
        assertThat(credentials.getPassword()).isNotBlank();
        verify(accounts).createAccount("7", new AccountDetails("marek-7", "Marek", "Kowalski"), credentials.getPassword());
        verify(accounts).grantRoleInEveryService("marek-7", role);
    }

    @Test
    void aCookGetsNoAccount() {
        givenWorkstation(6, "COOK");
        when(restaurantServiceClient.isRestaurantExist(1L)).thenReturn(true);
        when(employeeRepo.save(any(EmployeeEntity.class))).thenAnswer(call -> call.getArgument(0));

        Credentials credentials = service.addEmployee(employee("Marek", 6));

        assertThat(credentials.getUsername()).isNull();
        verifyNoInteractions(accounts);
    }

    @Test
    void renamingAnEmployeeRenamesTheAccountFoundByTheOldName() {
        WorkstationEntity waiter = givenWorkstation(5, "WAITER");
        when(restaurantServiceClient.isRestaurantExist(1L)).thenReturn(true);
        when(employeeRepo.findById(7L)).thenReturn(Optional.of(stored(waiter)));

        service.updateEmployee(employee("Piotr", 5), 7L);

        verify(accounts).updateAccount("marek-7", new AccountDetails("piotr-7", "Piotr", "Kowalski"));
    }

    @Test
    void dismissingAnEmployeeDeletesTheAccount() {
        WorkstationEntity waiter = givenWorkstation(5, "WAITER");
        when(employeeRepo.findById(7L)).thenReturn(Optional.of(stored(waiter)));

        service.dismissEmployee(7L);

        verify(accounts).deleteAccount("marek-7");
    }

    @Test
    void theLoginAnswerTakesTheNameAndRoleFromTheAccount() {
        Credentials credentials = new Credentials("marek-7", "secret");
        when(loginService.login(credentials)).thenReturn(new KeycloakResponse("access", "refresh", "300", "1800", "Bearer"));
        when(accounts.account("marek-7")).thenReturn(new AccountSummary("Marek", "Kowalski", "waiter"));
        when(employeeRepo.getEmployeeRestaurantId(7L)).thenReturn(Optional.of(1L));

        LoginResponse response = service.logIn(credentials);

        assertThat(response.getFullName()).isEqualTo("Marek Kowalski");
        assertThat(response.getRole()).isEqualTo("waiter");
        assertThat(response.getAccessToken()).isEqualTo("access");
        assertThat(response.getRefreshToken()).isEqualTo("refresh");
    }

    private WorkstationEntity givenWorkstation(int id, String code) {
        WorkstationEntity workstation = new WorkstationEntity();
        workstation.setWorkstationId(id);
        workstation.setCode(code);
        when(workstationRepo.findById(id)).thenReturn(Optional.of(workstation));
        return workstation;
    }

    private static EmployeeEntity stored(WorkstationEntity workstation) {
        EmployeeEntity employee = new EmployeeEntity();
        employee.setEmployeeId(7L);
        employee.setName("Marek");
        employee.setSurname("Kowalski");
        employee.setWorkstation(workstation);
        employee.setAddress(new AddressEntity());
        return employee;
    }

    private static Employee employee(String name, int workstationId) {
        return Employee.builder()
                .restaurantId(1L)
                .name(name)
                .surname("Kowalski")
                .workstationId(workstationId)
                .phoneNr("300 300 300")
                .pesel("06222157267")
                .accountNr("72109024025463152737292491")
                .salary(BigDecimal.valueOf(3000))
                .active(true)
                .employmentDate(LocalDate.of(2026, 1, 1))
                .address(Address.builder().city("Kraków").street("Długa").houseNr("1").postcode("30-001").build())
                .build();
    }
}
