package pl.restaurant.employeeservice.business.service;

import pl.restaurant.employeeservice.api.response.OwnProfile;
import pl.restaurant.security.RestaurantAccess;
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
    private KeycloakAccountClient keycloakAccountClient;
    private BusinessTime businessTime;
    private PagingPolicy pagingPolicy;
    private RequestLanguage requestLanguage;
    private RestaurantAccess restaurantAccess;
    private AdministratorAccess administratorAccess;

    @Override
    public EmployeeListView getEmployees(EmployeeFilters filter) {
        restaurantAccess.check(filter.getRestaurantId());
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
        restaurantAccess.check(employee.getRestaurantId());
        LocalDateTime dateTime = businessTime.localNow().withHour(1);
        List<ScheduleInfo> schedules = scheduleRepo.getSchedulesFromDate(dateTime, employee.getEmployeeId());
        RestaurantShortInfo restaurantInfo = restaurantServiceClient
                .getRestaurantShortInfo(employee.getRestaurantId());

        return EmployeeMapper.mapDataToInfo(employee, restaurantInfo, schedules);
    }

    @Override
    public ScheduleInfo addScheduleForEmployee(Schedule schedule) {
        EmployeeEntity employee = employeeRepo.findById(schedule.getEmployeeId())
                .orElseThrow(EmployeeNotFoundException::new);
        restaurantAccess.check(employee.getRestaurantId());
        if (scheduleRepo.getScheduleByDateAndEmployeeId(schedule.getStartShift(),
                schedule.getEndShift(), schedule.getEmployeeId()).isPresent()) {
            throw new ScheduleAlreadyExistsException();
        }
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
        restaurantAccess.check(employee.getRestaurantId());
        administratorAccess.checkWorkstation(employee.getWorkstationId());
        validateEmployee(employee);
        if (!restaurantServiceClient.isRestaurantExist(employee.getRestaurantId()))
            throw new RestaurantNotFoundException();
        AddressEntity address = addressRepo.save(AddressMapper.mapObjectToData(employee.getAddress()));
        WorkstationEntity workstation = workstationRepo.findById(employee.getWorkstationId())
                .orElseThrow(WorkstationNotFoundException::new);
        EmployeeEntity savedEmployee = employeeRepo
                .save(EmployeeMapper.mapObjectToData(employee, address, workstation));
        return accountRole(savedEmployee).map(role -> createKeycloakUser(savedEmployee, role)).orElseGet(Credentials::new);
    }

    @Override
    @Transactional
    public ScheduleInfo updateEmployeeSchedule(ScheduleInfo scheduleInfo) {
        ScheduleEntity schedule = scheduleRepo.findById(scheduleInfo.getId())
                .orElseThrow(ScheduleNotFoundException::new);
        restaurantAccess.check(schedule.getEmployee().getRestaurantId());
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
    public Credentials updateEmployee(Employee employee, Long employeeId) {
        EmployeeEntity employeeEntity = employeeRepo.findById(employeeId)
                .orElseThrow(EmployeeNotFoundException::new);
        restaurantAccess.check(employeeEntity.getRestaurantId());
        restaurantAccess.check(employee.getRestaurantId());
        administratorAccess.checkEmployee(employeeId);
        administratorAccess.checkWorkstation(employee.getWorkstationId());
        validateEmployee(employee);
        if (!restaurantServiceClient.isRestaurantExist(employee.getRestaurantId()))
            throw new RestaurantNotFoundException();
        String oldUsername = CredentialsGenerator.generateUsername(employeeEntity.getName(), employeeId);
        Optional<String> oldRole = accountRole(employeeEntity);
        employeeEntity.setRestaurantId(employee.getRestaurantId());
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
        return updateKeycloakUser(oldUsername, oldRole, employeeEntity);
    }

    @Override
    @Transactional
    public void dismissEmployee(Long employeeId) {
        EmployeeEntity employee = employeeRepo.findById(employeeId)
                .orElseThrow(EmployeeNotFoundException::new);
        restaurantAccess.check(employee.getRestaurantId());
        administratorAccess.checkEmployee(employeeId);
        employee.setActive(false);
        employee.setDismissalDate(businessTime.today());
        employeeRepo.save(employee);
        if (accountRole(employee.getWorkstation()).isPresent()) {
            keycloakAccountClient.deleteAccount(CredentialsGenerator
                    .generateUsername(employee.getName(), employee.getEmployeeId()));
        }
    }

    @Override
    @Transactional
    public void removeEmployeeSchedule(Long scheduleId) {
        restaurantAccess.check(scheduleRepo.getRestaurantId(scheduleId).orElseThrow(ScheduleNotFoundException::new));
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

    private static Optional<String> accountRole(EmployeeEntity employee) {
        return employee.isActive() ? accountRole(employee.getWorkstation()) : Optional.empty();
    }

    private static Optional<String> accountRole(WorkstationEntity workstation) {
        return switch (workstation.getCode()) {
            case ADMIN -> Optional.of("admin");
            case MANAGER -> Optional.of("manager");
            case WAITER -> Optional.of("waiter");
            default -> Optional.empty();
        };
    }

    private Credentials createKeycloakUser(EmployeeEntity employee, String role) {
        String password = CredentialsGenerator.generatePassword();
        AccountDetails details = accountDetails(employee);
        keycloakAccountClient.createAccount(employee.getEmployeeId().toString(), details, password);
        keycloakAccountClient.grantRoleInEveryService(details.username(), role);
        return new Credentials(details.username(), password);
    }

    private Credentials updateKeycloakUser(String oldUsername, Optional<String> oldRole, EmployeeEntity employee) {
        Optional<String> newRole = accountRole(employee);
        if (oldRole.isEmpty()) {
            return newRole.map(role -> createKeycloakUser(employee, role)).orElseGet(Credentials::new);
        }
        if (newRole.isEmpty()) {
            keycloakAccountClient.deleteAccount(oldUsername);
            return new Credentials();
        }
        AccountDetails details = accountDetails(employee);
        keycloakAccountClient.updateAccount(oldUsername, details);
        if (!newRole.equals(oldRole)) {
            keycloakAccountClient.revokeRoleInEveryService(details.username(), oldRole.get());
            keycloakAccountClient.grantRoleInEveryService(details.username(), newRole.get());
        }
        return new Credentials();
    }

    private static AccountDetails accountDetails(EmployeeEntity employee) {
        String username = CredentialsGenerator.generateUsername(employee.getName(), employee.getEmployeeId());
        return new AccountDetails(username, employee.getName(), employee.getSurname());
    }
}
