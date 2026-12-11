import {screen} from '@testing-library/angular';

import {aNewsInfo} from '../../../../testing/builders/news-info';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';

describe('News list', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('shows each news item\'s date as the day the backend sends', async () => {
    await renderApp('/news', {replies: backend =>
      backend.on('GET', '/news/list/info?pageNr=0').reply(200, [aNewsInfo({date: '2026-12-10'})]),
    });

    expect(screen.queryByText('10 grudnia 2026')).not.toBeNull();
  });

  it('shows the page heading', async () => {
    await renderApp('/news', {replies: backend => backend.on('GET', '/news/list/info?pageNr=0').reply(200, [aNewsInfo()])});

    expect(screen.queryByRole('heading', {name: 'Aktualności', level: 1})).not.toBeNull();
  });

  it('names each read-more link after its news item', async () => {
    await renderApp('/news', {replies: backend =>
      backend.on('GET', '/news/list/info?pageNr=0').reply(200, [aNewsInfo({title: 'Nowe menu zimowe'})]),
    });

    expect(screen.queryByRole('link', {name: 'Czytaj więcej: Nowe menu zimowe'})).not.toBeNull();
  });

  it('does not announce a news image by its address', async () => {
    await renderApp('/news', {replies: backend =>
      backend.on('GET', '/news/list/info?pageNr=0').reply(200, [aNewsInfo({imageUrl: 'https://example.test/zima.jpg'})]),
    });

    expect(screen.queryByRole('link', {name: 'Nowe menu zimowe'})).not.toBeNull();
    expect(screen.queryByRole('img', {name: 'https://example.test/zima.jpg'})).toBeNull();
  });
});
