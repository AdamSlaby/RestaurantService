package pl.restaurant.employeeservice.component;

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
import pl.restaurant.testdatabase.PostgresTest;

import java.net.URI;
import java.net.URL;

import static org.assertj.core.api.Assertions.assertThat;

@SuppressWarnings("removal")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@AutoConfigureTestRestTemplate
public class WorkstationControllerTest extends PostgresTest {
    @Autowired
    private TestRestTemplate restTemplate;

    @LocalServerPort
    private int port;

    private URL url;

    @BeforeEach
    public void setUrl() throws Exception {
        this.url = URI.create("http://localhost:" + port + "/").toURL();
    }

    @Test
    public void getAllWorkstationsSuccess() {
        //given
        //when
        ResponseEntity<WorkstationListView[]> response = restTemplate
                .getForEntity(this.url + "workstation", WorkstationListView[].class);
        //then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).extracting(WorkstationListView::getName).containsExactlyInAnyOrder(
                "Szef kuchni", "Menedżer", "Administrator", "Zastępca szefa kuchni", "Kucharz", "Asystent kucharzy",
                "Zespół sprzątający", "Kelner", "Recepcjonista", "Kierownik kuchni");
    }
}
