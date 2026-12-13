import {screen} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aNews, aNewsShortInfo} from '../../../testing/builders/news-info';
import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

const NEWS_LIST = '/news/list';

async function openNewsPage(): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/news', {
    session: aSession({role: 'admin', restaurantId: 'null'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('POST', NEWS_LIST).reply(200, {totalElements: 1, news: [aNewsShortInfo({id: 1, title: 'Nowe menu zimowe'})]});
    },
  });
  return backend;
}

async function openNewsDetails(user: User): Promise<FakeBackend> {
  const backend = await openNewsPage();
  backend.on('GET', '/news/details/1').reply(200, aNews({info: {newsId: 1, title: 'Nowe menu zimowe'}}));
  await user.click(screen.getByRole('button', {name: 'Edytuj: Nowe menu zimowe'}));
  await backend.settled();
  return backend;
}

describe('Worker news page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names each row\'s actions after the news title', async () => {
    await openNewsPage();

    expect(screen.queryByRole('button', {name: 'Zobacz pełne informacje: Nowe menu zimowe'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Edytuj: Nowe menu zimowe'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Usuń: Nowe menu zimowe'})).not.toBeNull();
  });

  it('names the publication-date filter\'s calendar button', async () => {
    await openNewsPage();

    expect(screen.queryByRole('button', {name: 'Wybierz datę publikacji'})).not.toBeNull();
  });

  it('names the button that closes the news details', async () => {
    const user = userEvent.setup();
    await openNewsDetails(user);

    expect(screen.queryByRole('button', {name: 'Zamknij detale wiadomości'})).not.toBeNull();
  });

  it('describes the news picture in Polish', async () => {
    const user = userEvent.setup();
    await openNewsDetails(user);

    expect(screen.queryByRole('img', {name: 'Aktualne zdjęcie wiadomości'})).not.toBeNull();
  });

  it('describes the preview of a chosen picture', async () => {
    const user = userEvent.setup();
    await openNewsDetails(user);

    await user.upload(screen.getByLabelText('Zdjęcie wiadomości'), new File(['jpg'], 'zima.jpg', {type: 'image/jpeg'}));

    expect(await screen.findByRole('img', {name: 'Podgląd wybranego zdjęcia'})).not.toBeNull();
  });

  it('empties the form at once when a new news item is started after editing one', async () => {
    const user = userEvent.setup();
    await openNewsDetails(user);

    await user.click(screen.getByRole('button', {name: 'Stwórz nową wiadomość'}));

    expect((screen.getByLabelText('Tytuł') as HTMLInputElement).value).toBe('');
  });
});
