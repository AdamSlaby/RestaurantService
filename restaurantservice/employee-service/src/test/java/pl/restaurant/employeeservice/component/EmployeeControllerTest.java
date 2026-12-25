package pl.restaurant.employeeservice.component;

import org.instancio.Instancio;
import org.instancio.settings.Keys;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.EntityExchangeResult;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.employeeservice.api.mapper.AddressMapper;
import pl.restaurant.employeeservice.api.request.Employee;
import pl.restaurant.employeeservice.api.response.EmployeeInfo;
import pl.restaurant.employeeservice.api.response.RestaurantShortInfo;
import pl.restaurant.employeeservice.business.service.RestaurantServiceClient;
import pl.restaurant.employeeservice.data.entity.AddressEntity;
import pl.restaurant.employeeservice.data.entity.EmployeeEntity;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URL;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@AutoConfigureRestTestClient
public class EmployeeControllerTest extends PostgresTest {
    private long seed;
    @Autowired
    private RestTestClient restTestClient;

    @Autowired
    private EmployeeRepo employeeRepo;

    @Autowired
    private WorkstationRepo workstationRepo;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @MockitoBean
    private RestaurantServiceClient client;

    @LocalServerPort
    private int port;

    private URL url;
    private Long employeeId;
    private Integer workstationId;

    @BeforeEach
    public void fillDatabase() throws Exception {
        EmployeeEntity employee = employeeRepo.save(getEmployee("COOK"));
        this.employeeId = employee.getEmployeeId();
        this.workstationId = employee.getWorkstation().getWorkstationId();
        this.url = URI.create("http://localhost:" + port + "/").toURL();
    }

    @AfterEach
    public void clear() {
        employeeRepo.deleteAll();
    }

    @Test
    public void getEmployeeInfoSuccess() {
        //given
        RestaurantShortInfo shortInfo = random(RestaurantShortInfo.class);
        //when
        when(client.getRestaurantShortInfo(any(Long.class))).thenReturn(shortInfo);
        EntityExchangeResult<EmployeeInfo> response = restTestClient
                .get().uri(url + "info/" + this.employeeId).exchange().returnResult(EmployeeInfo.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody().getPesel()).isEqualTo("06222157267");
    }

    @Test
    public void getEmployeeInfoFailure() {
        //given
        //when
        EntityExchangeResult<EmployeeInfo> response = restTestClient
                .get().uri(url + "info/" + 0).exchange().returnResult(EmployeeInfo.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    public void updateEmployeeSuccess() {
        //given
        Employee employee = mapDataToObject(getEmployee("WAITER"));
        String pesel = "75072666566";
        employee.setPesel(pesel);
        employee.setWorkstationId(this.workstationId);
        employee.setRestaurantId(2L);
        //when
        when(client.isRestaurantExist(any(Long.class))).thenReturn(true);
        EntityExchangeResult<String> response = restTestClient
                .method(HttpMethod.PUT).uri(url + this.employeeId.toString()).body(employee)
                .exchange().returnResult(String.class);
        EmployeeEntity updatedEmployee = employeeRepo.findById(this.employeeId).get();
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(updatedEmployee.getPesel()).isEqualTo(pesel);
        assertThat(updatedEmployee.getRestaurantId()).isEqualTo(2L);
    }

    @Test
    public void updateEmployeeFailureWorkstationNotFound() {
        //given
        Employee employee = mapDataToObject(getEmployee("WAITER"));
        employee.setWorkstationId(0);
        //when
        when(client.isRestaurantExist(any(Long.class))).thenReturn(true);
        EntityExchangeResult<String> response = restTestClient
                .method(HttpMethod.PUT).uri(url + this.employeeId.toString()).body(employee)
                .exchange().returnResult(String.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    private EmployeeEntity getEmployee(String role) {
        return EmployeeEntity.builder()
                .restaurantId(1L)
                .name("Marek")
                .surname("Kowalski")
                .workstation(getWorkstation(role))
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

    private Employee mapDataToObject(EmployeeEntity employee) {
        return Employee.builder()
                .restaurantId(employee.getRestaurantId())
                .name(employee.getName())
                .surname(employee.getSurname())
                .workstationId(employee.getWorkstation().getWorkstationId())
                .phoneNr(employee.getPhoneNr())
                .pesel(employee.getPesel())
                .accountNr(employee.getAccountNr())
                .salary(employee.getSalary())
                .active(employee.isActive())
                .employmentDate(employee.getEmploymentDate())
                .dismissalDate(employee.getDismissalDate())
                .address(AddressMapper.mapDataToObject(employee.getAddress()))
                .build();
    }

    private WorkstationEntity getWorkstation(String role) {
        return seededWorkstation(role);
    }

    private AddressEntity getAddress() {
        AddressEntity address = random(AddressEntity.class);
        address.setAddressId(null);
        address.setEmployee(null);
        address.setCity("Kielce");
        address.setStreet("Warszawska");
        address.setHouseNr("102");
        address.setFlatNr("10");
        address.setPostcode("25-100");
        return address;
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
