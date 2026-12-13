import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aNews, aNewsShortInfo} from '../../../testing/builders/news-info';
import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

const NEWS_LIST = '/news/list';

const WINTER_MENU = aNewsShortInfo({id: 1, employeeId: 1, title: 'Nowe menu zimowe', date: '2026-12-10'});
const CONCERT = aNewsShortInfo({id: 3, employeeId: 2, title: 'Koncert w sobotę', date: '2026-11-28'});

const FIRST_REQUEST = {sortEvent: null, pageNr: 0};
const DATE_SORT = {column: 'date', direction: 0};

async function openNewsPage(totalElements = 2): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/news', {
    session: aSession({role: 'admin', restaurantId: 'null'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('POST', NEWS_LIST).reply(200, {totalElements, news: [WINTER_MENU, CONCERT]});
    },
  });
  return backend;
}

function bodies(backend: FakeBackend): unknown[] {
  return backend.requests('POST', NEWS_LIST).map(request => request.body);
}

function lastBody(backend: FakeBackend): unknown {
  const all = bodies(backend);
  return all[all.length - 1];
}

function currentPage(): string | undefined {
  return screen.getByRole('listitem', {current: 'page'}).textContent?.replace(/\(current\)/, '').trim();
}

async function goToPage(user: User, backend: FakeBackend, page: string): Promise<void> {
  await user.click(screen.getByRole('link', {name: page}));
  await backend.settled();
}

async function sortByDate(user: User, backend: FakeBackend): Promise<void> {
  await user.click(screen.getByRole('columnheader', {name: 'Data publikacji'}));
  await backend.settled();
}

async function confirmRemoval(user: User, backend: FakeBackend): Promise<void> {
  await user.click(screen.getByRole('button', {name: 'Usuń: Nowe menu zimowe'}));
  await user.click(screen.getByRole('button', {name: 'Tak'}));
  await backend.settled();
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

  it('names the content field by its label', async () => {
    const user = userEvent.setup();
    await openNewsDetails(user);

    expect(screen.queryByRole('textbox', {name: 'Treść wiadomości'})).not.toBeNull();
  });

  it('empties the form at once when a new news item is started after editing one', async () => {
    const user = userEvent.setup();
    await openNewsDetails(user);

    await user.click(screen.getByRole('button', {name: 'Stwórz nową wiadomość'}));

    expect((screen.getByLabelText('Tytuł') as HTMLInputElement).value).toBe('');
  });

  it('lists the news the backend sends with their authors and publication days', async () => {
    await openNewsPage();

    const rows = ['Nowe menu zimowe', 'Koncert w sobotę'].map(title => {
      const row = within(screen.getByRole('row', {name: new RegExp(title)}));
      return [row.getByRole('rowheader'), ...row.getAllByRole('cell').slice(0, 3)].map(cell => cell.textContent?.trim());
    });
    expect(rows).toEqual([['1', '1', 'Nowe menu zimowe', '10 gru 2026'], ['3', '2', 'Koncert w sobotę', '28 lis 2026']]);
  });

  it('asks for the first page, unfiltered and unsorted, when it opens', async () => {
    const backend = await openNewsPage();

    expect(bodies(backend)).toEqual([FIRST_REQUEST]);
  });

  it('searches by news identifier, employee identifier and title', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage();

    await user.type(screen.getByPlaceholderText('Identyfikator wiadomości'), '3');
    await user.type(screen.getByPlaceholderText('Identyfikator pracownika'), '2');
    await user.type(screen.getByPlaceholderText('Tytuł wiadomości'), 'Koncert');
    await user.click(screen.getByRole('button', {name: 'Szukaj'}));
    await backend.settled();

    expect(lastBody(backend)).toEqual({newsId: '3', employeeId: '2', title: 'Koncert', sortEvent: null, pageNr: 0});
  });

  it('searches by publication day, sent as UTC midnight', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage();

    await user.type(screen.getByPlaceholderText('Data publikacji wiadomości'), '2026-12-10');
    await user.click(screen.getByRole('button', {name: 'Szukaj'}));
    await backend.settled();

    expect(lastBody(backend)).toEqual({date: '2026-12-10T00:00:00.000Z', sortEvent: null, pageNr: 0});
  });

  it('loads the page chosen in the pagination', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage(25);

    await goToPage(user, backend, '2');

    expect(lastBody(backend)).toEqual({sortEvent: null, pageNr: 1});
    expect(currentPage()).toBe('2');
  });

  it('sorts by publication day ascending, then descending, then not at all', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage();

    await sortByDate(user, backend);
    await sortByDate(user, backend);
    await sortByDate(user, backend);

    expect(bodies(backend).map(body => (body as {sortEvent: unknown}).sortEvent))
      .toEqual([null, DATE_SORT, {column: 'date', direction: 1}, {column: 'date', direction: 2}]);
  });

  // BUG? Only the sort request carries the sort; paging (and searching) ask for unsorted news while the column keeps its arrow.
  it('drops the sort when another page is loaded', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage(25);
    await sortByDate(user, backend);

    await goToPage(user, backend, '2');

    expect(lastBody(backend)).toEqual({sortEvent: null, pageNr: 1});
    expect(screen.getByRole('columnheader', {name: 'Data publikacji'}).getAttribute('aria-sort')).toBe('ascending');
  });

  // BUG? A search asks for the first page but leaves the pagination on the page shown before.
  it('leaves the pagination on the previous page after a search', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage(25);
    await goToPage(user, backend, '2');

    await user.click(screen.getByRole('button', {name: 'Szukaj'}));
    await backend.settled();

    expect(lastBody(backend)).toEqual({sortEvent: null, pageNr: 0});
    expect(currentPage()).toBe('2');
  });

  // BUG? Reset clears the filters but asks for the page shown instead of the first.
  it('asks for the page shown instead of the first on Reset', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage(25);
    await user.type(screen.getByPlaceholderText('Tytuł wiadomości'), 'Koncert');
    await goToPage(user, backend, '2');

    await user.click(screen.getByRole('button', {name: 'Reset'}));
    await backend.settled();

    expect(lastBody(backend)).toEqual({newsId: null, employeeId: null, title: null, date: null, sortEvent: null, pageNr: 1});
  });

  // BUG? Reset asks for unsorted news but the sorted column keeps its arrow.
  it('keeps the sort arrow on Reset although the news come unsorted', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage();
    await sortByDate(user, backend);

    await user.click(screen.getByRole('button', {name: 'Reset'}));
    await backend.settled();

    expect((lastBody(backend) as {sortEvent: unknown}).sortEvent).toBeNull();
    expect(screen.getByRole('columnheader', {name: 'Data publikacji'}).getAttribute('aria-sort')).toBe('ascending');
  });

  it('opens the news details from a row', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage();
    backend.on('GET', '/news/details/1').reply(200, aNews({info: {newsId: 1, title: 'Nowe menu zimowe'}}));

    await user.click(screen.getByRole('button', {name: 'Zobacz pełne informacje: Nowe menu zimowe'}));
    await backend.settled();

    expect(screen.queryByRole('heading', {name: 'Detale wiadomości'})).not.toBeNull();
  });

  it('asks for confirmation before removing a news item', async () => {
    const user = userEvent.setup();
    await openNewsPage();

    await user.click(screen.getByRole('button', {name: 'Usuń: Nowe menu zimowe'}));

    expect(within(screen.getByRole('dialog')).queryByRole('heading', {name: 'Czy usunąć wiadomość o identyfikatorze 1?'})).not.toBeNull();
  });

  it('removes the news item after confirmation and loads the list again', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage();
    backend.on('DELETE', '/news/1').reply(200, null);

    await confirmRemoval(user, backend);

    expect(backend.requests('DELETE', '/news/1').length).toBe(1);
    expect(bodies(backend).length).toBe(2);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the news item when the removal is cancelled', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage();

    await user.click(screen.getByRole('button', {name: 'Usuń: Nowe menu zimowe'}));
    await user.click(screen.getByRole('button', {name: 'Anuluj'}));
    await backend.settled();

    expect(backend.requests('DELETE', '/news/1')).toEqual([]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  // BUG? A refused removal leaves the dialog open with nothing but its question and buttons.
  it('says nothing when the backend refuses the removal', async () => {
    const user = userEvent.setup();
    const backend = await openNewsPage();
    backend.on('DELETE', '/news/1').reply(404, {newsId: 'Wiadomość o podanym iddentyfikatorze nie istnieje'});

    await confirmRemoval(user, backend);

    expect(screen.getByRole('dialog').textContent?.replace(/\s+/g, '')).toBe('Czyusunąćwiadomośćoidentyfikatorze1?TakAnuluj');
  });
});
