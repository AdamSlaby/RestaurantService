package pl.restaurant.employeeservice.business.service;

import pl.restaurant.employeeservice.api.response.OwnProfile;
import pl.restaurant.security.Role;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.restaurant.dictionary.RequestLanguage;
import pl.restaurant.employeeservice.api.mapper.AddressMapper;
import pl.restaurant.employeeservice.api.mapper.EmployeeMapper;
import pl.restaurant.employeeservice.api.mapper.ScheduleMapper;
import pl.restaurant.employeeservice.api.request.*;
import pl.restaurant.employeeservice.api.response.*;
import pl.restaurant.employeeservice.business.exception.*;
import pl.restaurant.employeeservice.business.utility.CredentialsGenerator;
import pl.restaurant.employeeservice.business.service.client.keycloak.AccountDetails;
import pl.restaurant.employeeservice.business.service.client.keycloak.AccountSummary;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountClient;
import pl.restaurant.employeeservice.business.utility.ValidationUtility;
import pl.restaurant.employeeservice.data.entity.AddressEntity;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.ScheduleEntity;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.AddressRepo;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.ScheduleRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.time.BusinessTime;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
@AllArgsConstructor
public class EmployeeServiceImpl implements EmployeeService {
    private static final String ADMIN = "ADMINISTRATOR";
    private static final String MANAGER = "MANAGER";
    private static final String WORKSTATION_TEXT = "w.text";
    private static final String WAITER = "WAITER";
    private EmployeeRepo employeeRepo;
    private ScheduleRepo scheduleRepo;
    private RestaurantServiceClient restaurantServiceClient;
    private AddressRepo addressRepo;
    private WorkstationRepo workstationRepo;
    private LoginService loginService;
    private KeycloakAccountClient keycloakAccountClient;
    private BusinessTime businessTime;
    private PagingPolicy pagingPolicy;
    private RequestLanguage requestLanguage;

    @Override
    public EmployeeListView getEmployees(EmployeeFilters filter) {
        Pageable pageable = mapSortEventToPageable(filter);
        Page<EmployeeShortInfo> page = employeeRepo.getEmployees(filter.getRestaurantId(), filter.getEmployeeId(),
                filter.getActive(), filter.getSurname(), filter.getWorkstationId(),
                requestLanguage.current(), pageable);
        return EmployeeListView.builder()
                .totalElements(page.getTotalElements())
                .employees(page.getContent())
                .build();
    }

    @Override
    @Transactional
    public EmployeeInfo getEmployeeInfo(Long employeeId) {
        EmployeeEntity employee = employeeRepo.findById(employeeId)
                .orElseThrow(EmployeeNotFoundException::new);
        LocalDateTime dateTime = businessTime.localNow().withHour(1);
        List<ScheduleInfo> schedules = scheduleRepo.getSchedulesFromDate(dateTime, employee.getEmployeeId());
        RestaurantShortInfo restaurantInfo = restaurantServiceClient
                .getRestaurantShortInfo(employee.getRestaurantId());

        return EmployeeMapper.mapDataToInfo(employee, restaurantInfo, schedules);
    }

    @Override
    public LoginResponse logIn(Credentials credentials) {
        KeycloakResponse response = loginService.login(credentials);
        AccountSummary account = keycloakAccountClient.account(credentials.getUsername());
        Long employeeId = CredentialsGenerator.employeeId(credentials.getUsername());
        Long restaurantId = null;
        Optional<Long> restaurantIdOpt = employeeRepo.getEmployeeRestaurantId(employeeId);
        if (restaurantIdOpt.isPresent())
            restaurantId = restaurantIdOpt.get();

        return LoginResponse.builder()
                .accessToken(response.getAccess_token())
                .refreshToken(response.getRefresh_token())
                .employeeId(employeeId)
                .fullName(account.firstName() + " " + account.lastName())
                .role(account.role())
                .restaurantId(restaurantId)
                .build();
    }

    @Override
    public void logOut(LogoutRequest logoutRequest) {
        loginService.logout(logoutRequest);
    }

    @Override
    public ScheduleInfo addScheduleForEmployee(Schedule schedule) {
        if (scheduleRepo.getScheduleByDateAndEmployeeId(schedule.getStartShift(),
                schedule.getEndShift(), schedule.getEmployeeId()).isPresent()) {
            throw new ScheduleAlreadyExistsException();
        }
        EmployeeEntity employee = employeeRepo.findById(schedule.getEmployeeId())
                .orElseThrow(EmployeeNotFoundException::new);
        ScheduleEntity savedSchedule = scheduleRepo.save(ScheduleEntity.builder()
                .employee(employee)
                .startShift(schedule.getStartShift())
                .endShift(schedule.getEndShift())
                .build());
        return ScheduleMapper.mapDataToInfo(savedSchedule);
    }

    @Override
    @Transactional(rollbackFor = NoSuchMethodError.class)
    public Credentials addEmployee(Employee employee) {
        validateEmployee(employee);
        if (!restaurantServiceClient.isRestaurantExist(employee.getRestaurantId()))
            throw new RestaurantNotFoundException();
        AddressEntity address = addressRepo.save(AddressMapper.mapObjectToData(employee.getAddress()));
        WorkstationEntity workstation = workstationRepo.findById(employee.getWorkstationId())
                .orElseThrow(WorkstationNotFoundException::new);
        EmployeeEntity savedEmployee = employeeRepo
                .save(EmployeeMapper.mapObjectToData(employee, address, workstation));
        if (isKeycloakUser(workstation)) {
            return createKeycloakUser(savedEmployee, workstation);
        }
        return new Credentials();
    }

    @Override
    @Transactional
    public ScheduleInfo updateEmployeeSchedule(ScheduleInfo scheduleInfo) {
        ScheduleEntity schedule = scheduleRepo.findById(scheduleInfo.getId())
                .orElseThrow(ScheduleNotFoundException::new);
        Optional<ScheduleEntity> savedSchedule = scheduleRepo.getScheduleByDateAndEmployeeId(scheduleInfo.getStartShift(),
                scheduleInfo.getEndShift(), schedule.getEmployee().getEmployeeId());
        if (savedSchedule.isPresent() && !Objects.equals(savedSchedule.get().getScheduleId(), scheduleInfo.getId())) {
            throw new ScheduleAlreadyExistsException();
        }
        schedule.setStartShift(scheduleInfo.getStartShift());
        schedule.setEndShift(scheduleInfo.getEndShift());
        return ScheduleMapper.mapDataToInfo(scheduleRepo.save(schedule));
    }

    @Override
    @Transactional
    public void updateEmployee(Employee employee, Long employeeId) {
        validateEmployee(employee);
        if (!restaurantServiceClient.isRestaurantExist(employee.getRestaurantId()))
            throw new RestaurantNotFoundException();
        EmployeeEntity employeeEntity = employeeRepo.findById(employeeId)
                .orElseThrow(EmployeeNotFoundException::new);
        String oldName = employeeEntity.getName();
        employeeEntity.setName(employee.getName());
        employeeEntity.setSurname(employee.getSurname());
        employeeEntity.setWorkstation(workstationRepo.findById(employee.getWorkstationId())
                .orElseThrow(WorkstationNotFoundException::new));
        employeeEntity.setPhoneNr(employee.getPhoneNr());
        employeeEntity.setPesel(employee.getPesel());
        employeeEntity.setAccountNr(employee.getAccountNr());
        employeeEntity.setSalary(employee.getSalary());
        employeeEntity.setActive(employee.getActive());
        employeeEntity.setEmploymentDate(employee.getEmploymentDate());
        employeeEntity.setDismissalDate(employee.getDismissalDate());
        employeeEntity.getAddress().setCity(employee.getAddress().getCity());
        employeeEntity.getAddress().setStreet(employee.getAddress().getStreet());
        employeeEntity.getAddress().setHouseNr(employee.getAddress().getHouseNr());
        employeeEntity.getAddress().setFlatNr(employee.getAddress().getFlatNr());
        employeeEntity.getAddress().setPostcode(employee.getAddress().getPostcode());
        employeeRepo.save(employeeEntity);
        if (isKeycloakUser(employeeEntity.getWorkstation())) {
            keycloakAccountClient.updateAccount(CredentialsGenerator.generateUsername(oldName, employeeId),
                    new AccountDetails(CredentialsGenerator.generateUsername(employee.getName(), employeeId),
                            employee.getName(), employee.getSurname()));
        }
    }

    @Override
    @Transactional
    public void dismissEmployee(Long employeeId) {
        EmployeeEntity employee = employeeRepo.findById(employeeId)
                .orElseThrow(EmployeeNotFoundException::new);
        employee.setActive(false);
        employee.setDismissalDate(businessTime.today());
        employeeRepo.save(employee);
        if (isKeycloakUser(employee.getWorkstation())) {
            keycloakAccountClient.deleteAccount(CredentialsGenerator
                    .generateUsername(employee.getName(), employee.getEmployeeId()));
        }
    }

    @Override
    @Transactional
    public void removeEmployeeSchedule(Long scheduleId) {
        scheduleRepo.deleteById(scheduleId);
    }

    @Override
    public boolean isAdminEmployeeExist(Long employeeId) {
        return employeeRepo.existsByEmployeeIdAndWorkstationCodeAndActive(employeeId, ADMIN, true);
    }

    @Override
    public String getEmployeeFullName(Long employeeId) {
        return employeeRepo.getEmployeeFullNameById(employeeId).orElseThrow(EmployeeNotFoundException::new);
    }

    @Override
    public Long getOwnRestaurantId(String username) {
        return employeeRepo.getEmployeeRestaurantId(CredentialsGenerator.employeeId(username)).orElse(null);
    }

    @Override
    public OwnProfile getOwnProfile(String username, Role role) {
        Long employeeId = CredentialsGenerator.employeeId(username);
        return new OwnProfile(employeeId, getEmployeeFullName(employeeId), role.toString(), getOwnRestaurantId(username));
    }

    private Pageable mapSortEventToPageable(EmployeeFilters filter) {
        if (filter.getSortEvent() == null) {
            return PageRequest.of(filter.getPageNr(), pagingPolicy.pageSize());
        } else {
            try {
                String column = filter.getSortEvent().getColumn();
                EmployeeEntity.class.getDeclaredField(column);
                if (column.equals("workstation"))
                    column = WORKSTATION_TEXT;
                if (filter.getSortEvent().getDirection().equals(SortDirection.ASC))
                    return PageRequest.of(filter.getPageNr(), pagingPolicy.pageSize(), Sort.by(Sort.Direction.ASC, column));
                else if (filter.getSortEvent().getDirection().equals(SortDirection.DESC)) {
                    return PageRequest.of(filter.getPageNr(), pagingPolicy.pageSize(), Sort.by(Sort.Direction.DESC, column));
                } else
                    return PageRequest.of(filter.getPageNr(), pagingPolicy.pageSize(), Sort.by(column));
            } catch (NoSuchFieldException e) {
                throw new ColumnNotFoundException();
            }
        }
    }

    private void validateEmployee(Employee employee) {
        ValidationUtility.validatePesel(employee.getPesel());
        ValidationUtility.validateAccountNr(employee.getAccountNr());
    }

    private boolean isKeycloakUser(WorkstationEntity workstation) {
        return Objects.equals(workstation.getCode(), ADMIN) || Objects.equals(workstation.getCode(), MANAGER) ||
                Objects.equals(workstation.getCode(), WAITER);
    }

    private Credentials createKeycloakUser(EmployeeEntity employee, WorkstationEntity workstation) {
        String password = CredentialsGenerator.generatePassword();
        String username = CredentialsGenerator.generateUsername(employee.getName(), employee.getEmployeeId());
        keycloakAccountClient.createAccount(employee.getEmployeeId().toString(),
                new AccountDetails(username, employee.getName(), employee.getSurname()), password);

        addRoles(username, workstation);
        return new Credentials(username, password);
    }

    private void addRoles(String username, WorkstationEntity workstation) {
        String role;
        if (Objects.equals(workstation.getCode(), ADMIN)) {
            role = "admin";
        } else if (Objects.equals(workstation.getCode(), MANAGER)) {
            role = "manager";
        } else {
            role = "waiter";
        }
        keycloakAccountClient.grantRoleInEveryService(username, role);
    }
}
