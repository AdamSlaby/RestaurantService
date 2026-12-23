package pl.restaurant.newsservice.business.service;

public interface PagingPolicy {
    int customerPageSize();

    int staffPageSize();
}
