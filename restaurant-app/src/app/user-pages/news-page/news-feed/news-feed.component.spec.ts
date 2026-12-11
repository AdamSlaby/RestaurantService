import {screen} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aNewsInfo} from '../../../../testing/builders/news-info';
import {FakeBackend} from '../../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';

const FIRST_PAGE = '/news/list/info?pageNr=0';
const SECOND_PAGE = '/news/list/info?pageNr=1';

async function openNewsList(...news: ReturnType<typeof aNewsInfo>[]): Promise<FakeBackend> {
  const {backend} = await renderApp('/news', {replies: replies => replies.on('GET', FIRST_PAGE).reply(200, news)});
  return backend;
}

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

  it('shows each news item with its title and content', async () => {
    await openNewsList(aNewsInfo({newsId: 1, title: 'Nowe menu zimowe', content: 'Od poniedziałku dania zimowe.'}));

    expect(screen.queryByRole('link', {name: 'Nowe menu zimowe'})).not.toBeNull();
    expect(screen.queryByText('Od poniedziałku dania zimowe.')).not.toBeNull();
  });

  it('opens a news item from its title', async () => {
    const user = userEvent.setup();
    const backend = await openNewsList(aNewsInfo({newsId: 4, title: 'Nowe menu zimowe'}));
    backend.on('GET', '/news/info/4').reply(200, aNewsInfo({newsId: 4, title: 'Nowe menu zimowe'}));

    await user.click(screen.getByRole('link', {name: 'Nowe menu zimowe'}));
    await backend.settled();

    expect(screen.queryByRole('heading', {name: 'Nowe menu zimowe', level: 1})).not.toBeNull();
  });

  it('opens a news item from its read-more link', async () => {
    const user = userEvent.setup();
    const backend = await openNewsList(aNewsInfo({newsId: 4, title: 'Nowe menu zimowe'}));
    backend.on('GET', '/news/info/4').reply(200, aNewsInfo({newsId: 4, title: 'Nowe menu zimowe'}));

    await user.click(screen.getByRole('link', {name: 'Czytaj więcej: Nowe menu zimowe'}));
    await backend.settled();

    expect(screen.queryByRole('heading', {name: 'Nowe menu zimowe', level: 1})).not.toBeNull();
  });

  it('adds the next page of news below the first when more are asked for', async () => {
    const user = userEvent.setup();
    const backend = await openNewsList(aNewsInfo({newsId: 1, title: 'Nowe menu zimowe'}));
    backend.on('GET', SECOND_PAGE).reply(200, [aNewsInfo({newsId: 2, title: 'Wigilia w restauracji'})]);

    await user.click(screen.getByRole('button', {name: 'Wczytaj więcej'}));
    await backend.settled();

    const titles = ['Nowe menu zimowe', 'Wigilia w restauracji'].filter(name => screen.queryByRole('link', {name}) !== null);
    expect(titles).toEqual(['Nowe menu zimowe', 'Wigilia w restauracji']);
  });

  it('stops offering more news once a page comes back empty', async () => {
    const user = userEvent.setup();
    const backend = await openNewsList(aNewsInfo());
    backend.on('GET', SECOND_PAGE).reply(200, []);

    await user.click(screen.getByRole('button', {name: 'Wczytaj więcej'}));
    await backend.settled();

    expect(screen.queryByRole('link', {name: 'Nowe menu zimowe'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Wczytaj więcej'})).toBeNull();
  });
});
