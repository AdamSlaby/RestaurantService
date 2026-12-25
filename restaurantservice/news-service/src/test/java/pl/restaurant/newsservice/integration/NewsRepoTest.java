package pl.restaurant.newsservice.integration;

import org.instancio.Instancio;
import org.instancio.settings.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.newsservice.api.response.NewsShortInfo;
import pl.restaurant.newsservice.data.entity.NewsEntity;
import pl.restaurant.newsservice.data.repository.NewsRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DataJpaTest
@ActiveProfiles("test")
public class NewsRepoTest extends PostgresTest {
    private long seed;
    @Autowired
    private NewsRepo newsRepo;

    private Long newsId;

    @BeforeEach
    public void fillDatabase() {
        this.newsId = newsRepo.save(getNews(1L, "Otwarcie restaurcji", LocalDate.now())).getNewsId();
        newsRepo.save(getNews(2L, "Zamkniecie restaurcji", LocalDate.now().plusDays(1)));
        newsRepo.save(getNews(1L, "Nowe danie w menu", LocalDate.now()));
        newsRepo.save(getNews(3L, "Nowe danie w menu", LocalDate.now().minusDays(1)));
    }

    @Test
    public void getNewsByNewsIdSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        String title = "Otwarcie restaurcji";
        //when
        Page<NewsShortInfo> page = newsRepo.getNews(this.newsId, null, null, null, pageable);
        //then
        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().get(0).getTitle()).isEqualTo(title);
        assertThat(page.getContent().get(0).getId()).isEqualTo(this.newsId);
    }

    @Test
    public void getNewsByEmployeeIdSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        Long employeeId = 1L;
        //when
        Page<NewsShortInfo> page = newsRepo.getNews(null, employeeId, null, null, pageable);
        //then
        assertThat(page.getContent()).hasSize(2);
        assertThat(page.getContent().get(0).getEmployeeId()).isEqualTo(employeeId);
    }

    @Test
    public void getNewsByTitleSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        String title = "restaurcji";
        //when
        Page<NewsShortInfo> page = newsRepo.getNews(null, null, title, null, pageable);
        //then
        assertThat(page.getContent()).hasSize(2);
        assertTrue(page.getContent().get(0).getTitle().contains(title));
        assertTrue(page.getContent().get(1).getTitle().contains(title));
    }

    @Test
    public void getNewsByDateSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        LocalDate now = LocalDate.now();
        //when
        Page<NewsShortInfo> page = newsRepo.getNews(null, null, null, now, pageable);
        //then
        assertThat(page.getContent()).hasSize(2);
        assertThat(page.getContent().get(0).getDate()).isEqualTo(now);
        assertThat(page.getContent().get(1).getDate()).isEqualTo(now);
    }

    @Test
    public void getNewsByTwoParametersSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        Long employeeId = 1L;
        LocalDate now = LocalDate.now();
        //when
        Page<NewsShortInfo> page = newsRepo.getNews(null, employeeId, null, now, pageable);
        //then
        assertThat(page.getContent()).hasSize(2);
        assertThat(page.getContent().get(0).getEmployeeId()).isEqualTo(employeeId);
        assertThat(page.getContent().get(0).getDate()).isEqualTo(now);
    }

    @Test
    public void getNewsByAllParametersSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        Long employeeId = 1L;
        String title = "restaurcji";
        LocalDate now = LocalDate.now();
        //when
        Page<NewsShortInfo> page = newsRepo.getNews(this.newsId, employeeId, title, now, pageable);
        //then
        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().get(0).getId()).isEqualTo(this.newsId);
        assertThat(page.getContent().get(0).getEmployeeId()).isEqualTo(employeeId);
        assertTrue(page.getContent().get(0).getTitle().contains(title));
        assertThat(page.getContent().get(0).getDate()).isEqualTo(now);
    }

    @Test
    public void getNewsByAllNullParametersSuccess() {
        //given
        Pageable pageable = PageRequest.of(0, 10);
        //when
        Page<NewsShortInfo> page = newsRepo.getNews(null, null, null, null, pageable);
        //then
        assertThat(page.getContent()).hasSize(4);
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
}
