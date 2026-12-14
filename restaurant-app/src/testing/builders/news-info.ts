import {NewsInfo} from '../../app/model/news/news-info';
import {NewsShortInfo} from '../../app/model/news/news-short-info';

/** A news item as the backend sends it: the date is a calendar day without a time. */
export type NewsInfoReply = Omit<NewsInfo, 'date'> & {date: string};

/** A row of the worker news list (`POST /news/list`), the date as the backend sends it. */
export type NewsShortInfoReply = Omit<NewsShortInfo, 'date'> & {date: string};

/** A news item with its author, as `GET /news/details/{id}` returns it. */
export interface NewsReply {
  info: NewsInfoReply;
  employeeName: string;
}

export function aNewsInfo(overrides: Partial<NewsInfoReply> = {}): NewsInfoReply {
  return {
    newsId: 1,
    imageUrl: 'https://example.test/news.jpg',
    title: 'Nowe menu zimowe',
    content: 'Od poniedziałku w karcie pojawią się dania zimowe.',
    date: '2026-12-10',
    ...overrides,
  };
}

export function aNewsShortInfo(overrides: Partial<NewsShortInfoReply> = {}): NewsShortInfoReply {
  return {
    id: 1,
    employeeId: 1,
    title: 'Nowe menu zimowe',
    date: '2026-12-10',
    ...overrides,
  };
}

export function aNews(overrides: {info?: Partial<NewsInfoReply>; employeeName?: string} = {}): NewsReply {
  return {
    info: aNewsInfo(overrides.info),
    employeeName: overrides.employeeName ?? 'Jan Kowalski',
  };
}
