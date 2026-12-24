package pl.restaurant.newsservice.api.response;

import java.util.List;

public record NewsPage(List<NewsInfo> news, boolean last) {
}
