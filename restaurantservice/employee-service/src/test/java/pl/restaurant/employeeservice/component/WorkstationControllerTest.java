package pl.restaurant.employeeservice.component;

import org.jeasy.random.EasyRandom;
import org.jeasy.random.EasyRandomParameters;
import org.jeasy.random.FieldPredicates;
import jakarta.persistence.GeneratedValue;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.employeeservice.api.response.WorkstationListView;
import pl.restaurant.employeeservice.data.entity.WorkstationEntity;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;

import java.net.URI;
import java.net.URL;

import static org.assertj.core.api.Assertions.assertThat;

@SuppressWarnings("removal")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@AutoConfigureTestRestTemplate
public class WorkstationControllerTest {
    @Autowired
    private TestRestTemplate restTemplate;

    @LocalServerPort
    private int port;

    @Autowired
    private WorkstationRepo workstationRepo;

    private URL url;

    @BeforeEach
    public void fillDatabase() throws Exception{
        EasyRandom easyRandom = new EasyRandom(getParameters());
        WorkstationEntity workstation = easyRandom.nextObject(WorkstationEntity.class);
        workstation.setEmployees(null);
        workstationRepo.save(workstation);
        WorkstationEntity workstation2 = easyRandom.nextObject(WorkstationEntity.class);
        workstation2.setEmployees(null);
        workstationRepo.save(workstation2);
        this.url = URI.create("http://localhost:" + port + "/").toURL();
    }

    @AfterEach
    public void clear() {
        workstationRepo.deleteAll();
    }

    @Test
    public void getAllWorkstationsSuccess() {
        //given
        //when
        ResponseEntity<WorkstationListView[]> response = restTemplate
                .getForEntity(this.url + "workstation", WorkstationListView[].class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).hasSize(2);
    }

    @SuppressWarnings("unchecked")
    private EasyRandomParameters getParameters() {
        EasyRandomParameters parameters = new EasyRandomParameters();
        parameters.stringLengthRange(3, 3);
        parameters.collectionSizeRange(1, 1);
        parameters.excludeField(FieldPredicates.isAnnotatedWith(GeneratedValue.class));
        return parameters;
    }
}
