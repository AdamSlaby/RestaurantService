package pl.restaurant.newsservice.integration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import pl.restaurant.newsservice.api.request.NewsFilters;
import pl.restaurant.newsservice.api.response.NewsInfo;
import pl.restaurant.newsservice.business.service.NewsService;
import pl.restaurant.newsservice.data.entity.NewsEntity;
import pl.restaurant.newsservice.data.repository.NewsRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {"app.paging.customer-page-size=2", "app.paging.staff-page-size=3"})
@ActiveProfiles("test")
class NewsPagingTest extends PostgresTest {
    @Autowired
    private NewsService newsService;

    @Autowired
    private NewsRepo newsRepo;

    @BeforeEach
    void fourNews() {
        for (int day = 1; day <= 4; day++) {
            newsRepo.save(NewsEntity.builder().employeeId(1L).title("Nowość " + day).content("Treść")
                    .imageKey("image-" + day + ".jpg").publishedDate(LocalDate.of(2026, 12, day)).build());
        }
    }

    @Test
    void customersGetPagesOfTheConfiguredSize() {
        assertThat(newsService.getNews(0).news()).hasSize(2);
        assertThat(newsService.getNews(1).news()).hasSize(2);
    }

    @Test
    void aFullPageIsTheLastOneWhenNoNewsFollow() {
        assertThat(newsService.getNews(0).last()).isFalse();
        assertThat(newsService.getNews(1).last()).isTrue();
        assertThat(newsService.getNews(2).last()).isTrue();
    }

    @Test
    void newsOfTheSameDayComeOnceNewestFirst() {
        newsRepo.findAll().forEach(news -> {
            news.setPublishedDate(LocalDate.of(2026, 12, 24));
            newsRepo.save(news);
        });

        List<Long> ids = Stream.of(0, 1).flatMap(page -> newsService.getNews(page).news().stream())
                .map(NewsInfo::getNewsId).toList();

        assertThat(ids).hasSize(4).isSortedAccordingTo(Comparator.reverseOrder()).doesNotHaveDuplicates();
    }

    @Test
    void staffGetPagesOfTheirConfiguredSize() {
        NewsFilters filters = new NewsFilters();
        filters.setPageNr(0);

        assertThat(newsService.getNewsList(filters).getNews()).hasSize(3);
    }
}
