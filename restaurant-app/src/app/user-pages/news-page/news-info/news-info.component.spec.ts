import {screen} from '@testing-library/angular';

import {aNewsInfo} from '../../../../testing/builders/news-info';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';
import {NewsInfo} from '../../../model/news/news-info';

async function openNews(news: NewsInfo): Promise<void> {
  await renderApp(`/news/${news.newsId}`, {replies: backend => backend.on('GET', `/news/info/${news.newsId}`).reply(200, news)});
}

describe('News detail', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('keeps the line breaks the author typed', async () => {
    await openNews(aNewsInfo({newsId: 7, content: 'Pierwszy akapit.\nDrugi akapit.'}));

    expect(screen.getByText(/Pierwszy akapit\./).innerText).toBe('Pierwszy akapit.\nDrugi akapit.');
  });

  it('shows text that looks like markup as it was typed, without turning it into HTML', async () => {
    await openNews(aNewsInfo({newsId: 7, content: 'Promocja <b>-20%</b> <a href="https://example.test">tutaj</a>'}));

    expect(screen.queryByText('Promocja <b>-20%</b> <a href="https://example.test">tutaj</a>')).not.toBeNull();
    expect(screen.queryByRole('link', {name: 'tutaj'})).toBeNull();
  });
});
