package pl.restaurant.newsservice.business.service;

import pl.restaurant.newsservice.api.request.NewsFilters;
import pl.restaurant.newsservice.api.request.NewsRequest;
import pl.restaurant.newsservice.api.response.News;
import pl.restaurant.newsservice.api.response.NewsInfo;
import pl.restaurant.newsservice.api.response.NewsListView;
import pl.restaurant.newsservice.api.response.NewsPage;

import jakarta.servlet.http.HttpServletRequest;

public interface NewsService {
    NewsInfo getNewsInfo(Long newsId);
    NewsPage getNews(Integer pageNr);
    News getNewsDetails(Long newsId, HttpServletRequest request);
    NewsListView getNewsList(NewsFilters newsFilters);
    void createNews(NewsRequest news);
    void updateNews(Long newsId, NewsRequest news);
    void removeNews(Long newsId);
}
