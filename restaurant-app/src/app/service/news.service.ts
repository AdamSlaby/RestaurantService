import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { errorsShownByPage, loadRequest } from '../interceptor/request-kind';
import { News } from '../model/news/news';
import { NewsFilters } from '../model/news/news-filters';
import { NewsInfo } from '../model/news/news-info';
import { NewsListView } from '../model/news/news-list-view';
import { NewsPage } from '../model/news/news-page';
import { API_URL } from './api-url';

@Service()
export class NewsService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/news`;
	private GET_NEWS_INFO = `${this.COMMON_URL}/info/`;
	private GET_NEWS_CLIENT = `${this.COMMON_URL}/list/info`;
	private GET_NEWS = `${this.COMMON_URL}/details/`;
	private GET_NEWS_LIST = `${this.COMMON_URL}/list`;
	private ADD_NEWS = `${this.COMMON_URL}/`;
	private PATCH_NEWS = `${this.COMMON_URL}/`;
	private DELETE_NEWS = `${this.COMMON_URL}/`;

	public getNewsInfo(newsId: number): Observable<NewsInfo> {
		return this.http.get<NewsInfo>(this.GET_NEWS_INFO + newsId, { context: publicRequest() });
	}

	public getNewsClientList(pageNr: number): Observable<NewsPage> {
		return this.http.get<NewsPage>(this.GET_NEWS_CLIENT + '?pageNr=' + pageNr, { context: publicRequest() });
	}

	public getNews(newsId: number): Observable<News> {
		return this.http.get<News>(this.GET_NEWS + newsId);
	}

	public getNewsList(filters: NewsFilters): Observable<NewsListView> {
		return this.http.post<NewsListView>(this.GET_NEWS_LIST, filters, { context: loadRequest() });
	}

	public addNews(data: FormData): Observable<void> {
		return this.http.post<void>(this.ADD_NEWS, data);
	}

	public patchNews(data: FormData, newsId: number): Observable<void> {
		return this.http.patch<void>(this.PATCH_NEWS + newsId, data);
	}

	public deleteNews(newsId: number): Observable<void> {
		return this.http.delete<void>(this.DELETE_NEWS + newsId, { context: errorsShownByPage() });
	}
}
