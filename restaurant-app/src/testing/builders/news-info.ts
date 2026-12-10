import {NewsInfo} from '../../app/model/news/news-info';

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
