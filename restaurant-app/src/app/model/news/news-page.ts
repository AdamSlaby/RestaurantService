import { NewsInfo } from './news-info';

/** A page of the public news list; `last` when no news follow it. */
export interface NewsPage {
	news: NewsInfo[];
	last: boolean;
}
