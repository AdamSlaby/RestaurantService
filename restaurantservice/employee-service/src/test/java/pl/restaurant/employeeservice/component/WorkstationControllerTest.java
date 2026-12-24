package pl.restaurant.employeeservice.component;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.client.EntityExchangeResult;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.employeeservice.api.response.WorkstationListView;
import pl.restaurant.testdatabase.PostgresTest;

import java.net.URI;
import java.net.URL;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@AutoConfigureRestTestClient
public class WorkstationControllerTest extends PostgresTest {
    @Autowired
    private RestTestClient restTestClient;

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
        EntityExchangeResult<WorkstationListView[]> response = restTestClient
                .get().uri(this.url + "workstation").exchange().returnResult(WorkstationListView[].class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody()).extracting(WorkstationListView::getName).containsExactlyInAnyOrder(
                "Szef kuchni", "Menedżer", "Administrator", "Zastępca szefa kuchni", "Kucharz", "Asystent kucharzy",
                "Zespół sprzątający", "Kelner", "Recepcjonista", "Kierownik kuchni");
    }

    @Test
    void theWorkstationsAreNamedInTheLanguageOfTheRequest() {
        WorkstationListView[] workstations = restTestClient.get().uri(this.url + "workstation")
                .header("Accept-Language", "en").exchange()
                .returnResult(WorkstationListView[].class).getResponseBody();

        assertThat(workstations).extracting(WorkstationListView::getId, WorkstationListView::getName)
                .startsWith(tuple(1, "Head chef"), tuple(2, "Manager"), tuple(3, "Administrator"));
    }
}
