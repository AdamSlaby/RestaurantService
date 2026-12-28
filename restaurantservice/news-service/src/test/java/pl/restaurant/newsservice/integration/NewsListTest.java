package pl.restaurant.newsservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.newsservice.api.request.NewsFilters;
import pl.restaurant.newsservice.api.request.SortDirection;
import pl.restaurant.newsservice.api.request.SortEvent;
import pl.restaurant.newsservice.api.response.NewsShortInfo;
import pl.restaurant.newsservice.business.service.NewsService;
import pl.restaurant.newsservice.data.entity.NewsEntity;
import pl.restaurant.newsservice.data.repository.NewsRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class NewsListTest extends PostgresTest {
    private static final int NEWS = 18;

    @Autowired
    private NewsService newsService;

    @Autowired
    private NewsRepo newsRepo;

    private List<Long> newestFirst;

    @BeforeEach
    void addNewsOfOneDay() {
        newestFirst = IntStream.range(0, NEWS).mapToObj(i -> savedNews("Nowość " + i)).toList().reversed();
    }

    @AfterEach
    void clear() {
        newsRepo.deleteAll();
    }

    @Test
    void theNewestNewsComeFirst() {
        assertThat(idsOnBothPages(null)).isEqualTo(newestFirst);
    }

    @Test
    void aSortTurnedOffGivesTheNewestNewsFirst() {
        assertThat(idsOnBothPages(new SortEvent("date", SortDirection.EMPTY))).isEqualTo(newestFirst);
    }

    @Test
    void newsOfTheSameDayComeNewestFirst() {
        assertThat(idsOnBothPages(new SortEvent("date", SortDirection.ASC))).isEqualTo(newestFirst);
    }

    private List<Long> idsOnBothPages(SortEvent sort) {
        return Stream.of(0, 1)
                .flatMap(page -> newsService.getNewsList(new NewsFilters(null, null, null, null, sort, page)).getNews().stream())
                .map(NewsShortInfo::getId)
                .toList();
    }

    private Long savedNews(String title) {
        return newsRepo.save(NewsEntity.builder().employeeId(1L).title(title).content("Treść").imageKey("image.jpg")
                .publishedDate(LocalDate.of(2026, 12, 24)).build()).getNewsId();
    }
}
