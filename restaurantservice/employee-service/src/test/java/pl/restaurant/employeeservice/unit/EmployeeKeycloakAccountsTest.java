package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InOrder;
import pl.restaurant.dictionary.Language;
import pl.restaurant.employeeservice.api.request.Address;
import pl.restaurant.employeeservice.api.request.Credentials;
import pl.restaurant.employeeservice.api.request.Employee;
import pl.restaurant.employeeservice.business.service.AdministratorAccess;
import pl.restaurant.employeeservice.business.service.EmployeeServiceImpl;
import pl.restaurant.employeeservice.business.service.RestaurantServiceClient;
import pl.restaurant.employeeservice.business.service.client.keycloak.AccountDetails;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountClient;
import pl.restaurant.employeeservice.data.entity.AddressEntity;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.AddressRepo;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.ScheduleRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.BusinessTime;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

class EmployeeKeycloakAccountsTest {
    private final EmployeeRepo employeeRepo = mock(EmployeeRepo.class);
    private final AddressRepo addressRepo = mock(AddressRepo.class);
    private final WorkstationRepo workstationRepo = mock(WorkstationRepo.class);
    private final RestaurantServiceClient restaurantServiceClient = mock(RestaurantServiceClient.class);
    private final KeycloakAccountClient accounts = mock(KeycloakAccountClient.class);
    private final EmployeeServiceImpl service = new EmployeeServiceImpl(employeeRepo, mock(ScheduleRepo.class),
            restaurantServiceClient, addressRepo, workstationRepo, accounts, mock(BusinessTime.class), () -> 10,
            () -> Language.PL, mock(RestaurantAccess.class),
            mock(AdministratorAccess.class));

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
    void renamingAloneChangesNoRole() {
        givenStoredEmployeeAs("WAITER");
        givenWorkstation(5, "WAITER");

        service.updateEmployee(employee("Piotr", 5), 7L);

        verify(accounts, never()).revokeRoleInEveryService(any(), any());
        verify(accounts, never()).grantRoleInEveryService(any(), any());
    }

    @Test
    void anotherPositionThatSignsInReplacesTheRole() {
        givenStoredEmployeeAs("ADMINISTRATOR");
        givenWorkstation(5, "WAITER");

        Credentials credentials = service.updateEmployee(employee("Piotr", 5), 7L);

        assertThat(credentials.getUsername()).isNull();
        InOrder inOrder = inOrder(accounts);
        inOrder.verify(accounts).updateAccount("marek-7", new AccountDetails("piotr-7", "Piotr", "Kowalski"));
        inOrder.verify(accounts).revokeRoleInEveryService("piotr-7", "admin");
        inOrder.verify(accounts).grantRoleInEveryService("piotr-7", "waiter");
        verifyNoMoreInteractions(accounts);
    }

    @Test
    void aPositionWithoutSigningInTakesTheAccountAway() {
        givenStoredEmployeeAs("MANAGER");
        givenWorkstation(6, "COOK");

        service.updateEmployee(employee("Piotr", 6), 7L);

        verify(accounts).deleteAccount("marek-7");
        verifyNoMoreInteractions(accounts);
    }

    @Test
    void anEmployeeMadeInactiveLosesTheAccount() {
        givenStoredEmployeeAs("WAITER");
        givenWorkstation(5, "WAITER");
        Employee inactive = employee("Marek", 5);
        inactive.setActive(false);

        service.updateEmployee(inactive, 7L);

        verify(accounts).deleteAccount("marek-7");
        verifyNoMoreInteractions(accounts);
    }

    @Test
    void aCookWhoBecomesAWaiterGetsAnAccountAndItsPasswordIsAnswered() {
        givenStoredEmployeeAs("COOK");
        givenWorkstation(5, "WAITER");

        Credentials credentials = service.updateEmployee(employee("Marek", 5), 7L);

        assertThat(credentials.getUsername()).isEqualTo("marek-7");
        verify(accounts).createAccount("7", new AccountDetails("marek-7", "Marek", "Kowalski"), credentials.getPassword());
        verify(accounts).grantRoleInEveryService("marek-7", "waiter");
        verifyNoMoreInteractions(accounts);
    }

    @Test
    void dismissingAnEmployeeDeletesTheAccount() {
        WorkstationEntity waiter = givenWorkstation(5, "WAITER");
        when(employeeRepo.findById(7L)).thenReturn(Optional.of(stored(waiter)));

        service.dismissEmployee(7L);

        verify(accounts).deleteAccount("marek-7");
    }

    private WorkstationEntity givenWorkstation(int id, String code) {
        WorkstationEntity workstation = new WorkstationEntity();
        workstation.setWorkstationId(id);
        workstation.setCode(code);
        when(workstationRepo.findById(id)).thenReturn(Optional.of(workstation));
        return workstation;
    }

    private void givenStoredEmployeeAs(String code) {
        when(restaurantServiceClient.isRestaurantExist(1L)).thenReturn(true);
        WorkstationEntity workstation = givenWorkstation(1, code);
        when(employeeRepo.findById(7L)).thenReturn(Optional.of(stored(workstation)));
    }

    private static EmployeeEntity stored(WorkstationEntity workstation) {
        EmployeeEntity employee = new EmployeeEntity();
        employee.setEmployeeId(7L);
        employee.setActive(true);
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
