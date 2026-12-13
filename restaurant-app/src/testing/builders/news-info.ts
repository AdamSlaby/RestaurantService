import {News} from '../../app/model/news/news';
import {NewsInfo} from '../../app/model/news/news-info';
import {NewsShortInfo} from '../../app/model/news/news-short-info';

/** A news item as the backend sends it: the date is a calendar day without a time. */
export function aNewsInfo(overrides: Partial<Record<keyof NewsInfo, unknown>> = {}): NewsInfo {
  return {
    newsId: 1,
    imageUrl: 'https://example.test/news.jpg',
    title: 'Nowe menu zimowe',
    content: 'Od poniedziałku w karcie pojawią się dania zimowe.',
    date: '2026-12-10',
    ...overrides,
  } as unknown as NewsInfo;
}

/** A row of the worker news list (`POST /news/list`). */
export function aNewsShortInfo(overrides: Partial<Record<keyof NewsShortInfo, unknown>> = {}): NewsShortInfo {
  return {
    id: 1,
    employeeId: 1,
    title: 'Nowe menu zimowe',
    date: '2026-12-10',
    ...overrides,
  } as unknown as NewsShortInfo;
}

/** A news item with its author, as `GET /news/details/{id}` returns it. */
export function aNews(overrides: {info?: Partial<Record<keyof NewsInfo, unknown>>; employeeName?: string} = {}): News {
  return {
    info: aNewsInfo(overrides.info),
    employeeName: overrides.employeeName ?? 'Jan Kowalski',
  };
}
