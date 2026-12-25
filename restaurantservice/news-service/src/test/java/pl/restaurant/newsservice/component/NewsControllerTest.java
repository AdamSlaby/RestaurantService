package pl.restaurant.newsservice.component;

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
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.newsservice.api.response.News;
import pl.restaurant.newsservice.api.response.NewsPage;
import pl.restaurant.newsservice.business.service.EmployeeServiceClient;
import pl.restaurant.newsservice.data.entity.NewsEntity;
import pl.restaurant.newsservice.data.repository.NewsRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.net.URI;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@AutoConfigureRestTestClient
public class NewsControllerTest extends PostgresTest {
    private long seed;
    @Autowired
    private RestTestClient restTestClient;

    @Autowired
    private NewsRepo newsRepo;

    @MockitoBean
    private EmployeeServiceClient client;

    @Autowired
    private FileStoragePolicy fileStoragePolicy;

    @LocalServerPort
    private int port;

    private URL url;
    private Long newsId;

    @BeforeEach
    public void setUp() throws Exception {
        this.newsId = newsRepo.save(getNews(1L, "Otwarcie restaurcji", LocalDate.now())).getNewsId();
        newsRepo.save(getNews(2L, "Zamkniecie restaurcji", LocalDate.now()));
        newsRepo.save(getNews(1L, "Nowe danie w menu", LocalDate.now()));
        newsRepo.save(getNews(3L, "Nowe danie w menu", LocalDate.now()));
        this.url = URI.create("http://localhost:" + port + "/").toURL();
    }

    @AfterEach
    public void clear() {
        newsRepo.deleteAll();
    }

    @Test
    public void getNewsDetailsSuccess() {
        //given
        String fullname = "Maciek Kowalski";
        //when
        when(client.getEmployeeFullName(any(), any(Long.class))).thenReturn(fullname);
        EntityExchangeResult<News> response = restTestClient
                .get().uri(this.url + "details/" + this.newsId).exchange().returnResult(News.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody().getInfo().getNewsId()).isEqualTo(this.newsId);
        assertThat(response.getResponseBody().getEmployeeName()).isEqualTo(fullname);
    }

    @Test
    public void getNewsDetailsFailure() {
        //given
        //when
        EntityExchangeResult<News> response = restTestClient
                .get().uri(this.url + "details/" + 0).exchange().returnResult(News.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    public void getNewsListSuccess() {
        //given
        int pageNr = 0;
        //when
        EntityExchangeResult<NewsPage> response = restTestClient
                .get().uri(this.url + "list/info?pageNr=" + pageNr).exchange().returnResult(NewsPage.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
        assertThat(response.getResponseBody().news()).hasSize(4);
        assertThat(response.getResponseBody().news().get(0).getContent().length()).isGreaterThan(0);
    }

    @Test
    public void getNewsListFailure() {
        //given
        int pageNr = -1;
        //when
        EntityExchangeResult<String> response = restTestClient
                .get().uri(this.url + "list/info?pageNr=" + pageNr).exchange().returnResult(String.class);
        //then
        assertThat(response.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertNotNull(response.getResponseBody());
    }

    private NewsEntity getNews(Long employeeId, String title, LocalDate date) {
        NewsEntity news = random(NewsEntity.class);
        news.setNewsId(null);
        news.setEmployeeId(employeeId);
        news.setTitle(title);
        news.setPublishedDate(date);
        return news;
    }

    private <T> T random(Class<T> type) {
        return Instancio.of(type)
                .withSetting(Keys.STRING_MIN_LENGTH, 10).withSetting(Keys.STRING_MAX_LENGTH, 10)
                .withSetting(Keys.COLLECTION_MIN_SIZE, 1).withSetting(Keys.COLLECTION_MAX_SIZE, 3)
                .withSeed(seed++)
                .create();
    }

    @Test
    public void aStoredImageIsServedFromTheNewsImageFolder() throws Exception {
        //given
        Files.createDirectories(fileStoragePolicy.basePath());
        Path image = fileStoragePolicy.basePath().resolve("served-by-controller-test.jpg");
        Files.write(image, new byte[]{1, 2, 3});
        try {
            //when
            EntityExchangeResult<byte[]> response = restTestClient
                    .get().uri(this.url + "image/served-by-controller-test.jpg").exchange().returnResult(byte[].class);
            //then
            assertThat(response.getStatus()).isEqualTo(HttpStatus.OK);
            assertThat(response.getResponseBody()).containsExactly(1, 2, 3);
        } finally {
            Files.delete(image);
        }
    }
}
