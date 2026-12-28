package pl.restaurant.newsservice.business.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import pl.restaurant.newsservice.api.request.NewsFilters;
import pl.restaurant.newsservice.api.request.NewsRequest;
import pl.restaurant.newsservice.api.request.SortDirection;
import pl.restaurant.newsservice.api.response.News;
import pl.restaurant.newsservice.api.response.NewsInfo;
import pl.restaurant.newsservice.api.response.NewsListView;
import pl.restaurant.newsservice.api.response.NewsPage;
import pl.restaurant.newsservice.api.response.NewsShortInfo;
import pl.restaurant.filestorage.FileStorageException;
import pl.restaurant.filestorage.FileStoragePolicy;
import pl.restaurant.filestorage.ImageStore;
import pl.restaurant.filestorage.RejectedFileException;
import pl.restaurant.newsservice.business.exception.CannotSaveImageException;
import pl.restaurant.newsservice.business.exception.ColumnNotFoundException;
import pl.restaurant.newsservice.business.exception.EmployeeNotFoundException;
import pl.restaurant.newsservice.business.exception.IncorrectImageException;
import pl.restaurant.newsservice.business.exception.IncorrectImageExtensionException;
import pl.restaurant.newsservice.business.exception.InvalidImageSizeException;
import pl.restaurant.newsservice.business.exception.NewsNotFoundException;
import pl.restaurant.newsservice.data.entity.NewsEntity;
import pl.restaurant.newsservice.data.repository.NewsRepo;
import pl.restaurant.time.BusinessTime;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.transaction.annotation.Transactional;
import java.io.IOException;

@Service
public class NewsServiceImpl implements NewsService {
    private static final String PUBLISHED_DATE = "publishedDate";
    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "newsId");
    private final NewsRepo newsRepo;
    private final EmployeeServiceClient serviceClient;
    private final ImageStore imageStore;
    private final FileStoragePolicy fileStoragePolicy;
    private final BusinessTime businessTime;
    private final PagingPolicy pagingPolicy;

    public NewsServiceImpl(NewsRepo newsRepo, EmployeeServiceClient serviceClient, ImageStore imageStore,
                           FileStoragePolicy fileStoragePolicy, BusinessTime businessTime, PagingPolicy pagingPolicy) {
        this.newsRepo = newsRepo;
        this.serviceClient = serviceClient;
        this.imageStore = imageStore;
        this.fileStoragePolicy = fileStoragePolicy;
        this.businessTime = businessTime;
        this.pagingPolicy = pagingPolicy;
    }

    @Override
    public NewsInfo getNewsInfo(Long newsId) {
        return newsRepo.findById(newsId).map(this::toNewsInfo).orElseThrow(NewsNotFoundException::new);
    }

    @Override
    public NewsPage getNews(Integer pageNr) {
        Pageable pageable = PageRequest.of(pageNr, pagingPolicy.customerPageSize(),
                Sort.by(Sort.Direction.DESC, "publishedDate", "newsId"));
        Page<NewsInfo> page = newsRepo.findAll(pageable).map(this::toNewsInfo);
        page.forEach(el -> {
                    int index = el.getContent().indexOf(".", 200);
                    if (index >= 200)
                        el.setContent(el.getContent().substring(0, index + 1));
                });
        return new NewsPage(page.getContent(), page.isLast());
    }

    @Override
    public News getNewsDetails(Long newsId, HttpServletRequest request) {
        NewsInfo info = newsRepo.findById(newsId).map(this::toNewsInfo).orElseThrow(NewsNotFoundException::new);
        String fullName = serviceClient.getEmployeeFullName(request.getHeader("Authorization"), newsRepo
                .getNewsEmployeeId(newsId)
                .orElseThrow(NewsNotFoundException::new));
        return News.builder()
                .employeeName(fullName)
                .info(info)
                .build();
    }

    @Override
    public NewsListView getNewsList(NewsFilters filters) {
        Pageable pageable = mapSortEventToPageable(filters);
        Page<NewsShortInfo> page = newsRepo.getNews(filters.getNewsId(), filters.getEmployeeId(),
                filters.getTitle(), filters.getDate(), pageable);
        return NewsListView.builder()
                .totalElements(page.getTotalElements())
                .news(page.getContent())
                .build();
    }

    @Override
    @Transactional
    public void createNews(NewsRequest news) {
        requireImage(news.getImage());
        String imageKey = storeImage(news.getImage());
        if (!serviceClient.isAdminEmployeeExist(news.getEmployeeId()))
            throw new EmployeeNotFoundException();
        newsRepo.save(NewsEntity.builder()
                .employeeId(news.getEmployeeId())
                .title(news.getTitle())
                .content(news.getContent())
                .imageKey(imageKey)
                .publishedDate(businessTime.today())
                .build());
    }

    @Override
    @Transactional
    public void updateNews(Long newsId, NewsRequest news) {
        if (!serviceClient.isAdminEmployeeExist(news.getEmployeeId()))
            throw new EmployeeNotFoundException();
        NewsEntity newsEntity = newsRepo.findById(newsId).orElseThrow(NewsNotFoundException::new);
        if (news.getImage() != null) {
            String imageKey = storeImage(news.getImage());
            imageStore.deleteAfterCommit(newsEntity.getImageKey());
            newsEntity.setImageKey(imageKey);
        }
        newsEntity.setTitle(news.getTitle());
        newsEntity.setContent(news.getContent());
        newsRepo.save(newsEntity);
    }

    @Override
    @Transactional
    public void removeNews(Long newsId) {
        NewsEntity newsEntity = newsRepo.findById(newsId).orElseThrow(NewsNotFoundException::new);
        imageStore.deleteAfterCommit(newsEntity.getImageKey());
        newsRepo.deleteById(newsId);
    }

    private Pageable mapSortEventToPageable(NewsFilters filters) {
        if (filters.getSortEvent() == null || filters.getSortEvent().getDirection() == SortDirection.EMPTY) {
            return PageRequest.of(filters.getPageNr(), pagingPolicy.staffPageSize(), NEWEST_FIRST);
        } else {
            try {
                String column = filters.getSortEvent().getColumn();
                if (column.equals("date")) {
                    column = PUBLISHED_DATE;
                }
                NewsEntity.class.getDeclaredField(column);
                Sort.Direction direction = filters.getSortEvent().getDirection().equals(SortDirection.DESC)
                        ? Sort.Direction.DESC : Sort.Direction.ASC;
                return PageRequest.of(filters.getPageNr(), pagingPolicy.staffPageSize(), Sort.by(direction, column).and(NEWEST_FIRST));
            } catch (NoSuchFieldException e) {
                throw new ColumnNotFoundException();
            }
        }
    }

    private NewsInfo toNewsInfo(NewsEntity news) {
        return new NewsInfo(news.getNewsId(), fileStoragePolicy.publicUrl(news.getImageKey()), news.getTitle(),
                news.getContent(), news.getPublishedDate());
    }

    private void requireImage(MultipartFile image) {
        if (image == null) {
            throw new IncorrectImageException();
        }
    }

    private String storeImage(MultipartFile image) {
        try {
            return imageStore.storeForTransaction(image.getInputStream());
        } catch (RejectedFileException ex) {
            throw switch (ex.reason()) {
                case EMPTY -> new IncorrectImageException();
                case TOO_LARGE -> new InvalidImageSizeException();
                case TYPE_NOT_ALLOWED -> new IncorrectImageExtensionException();
            };
        } catch (IOException | FileStorageException ex) {
            throw new CannotSaveImageException();
        }
    }
}
