import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aMealInfo, aMealShortInfo, aMenuView, anIngredientView} from '../../../testing/builders/meal';
import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

const MEAL_LIST = '/menu/meal/list';
const ZUREK = aMealShortInfo({id: 1, type: 'Zupy', name: 'Żurek', price: 18.5});
const PIEROGI = aMealShortInfo({id: 2, type: 'Dania główne', name: 'Pierogi ruskie', price: 24});

const FIRST_REQUEST = {typeId: null, sortEvent: null, pageNr: 0};
const PRICE_SORT = {column: 'price', direction: 0};

const MENUS = [
  aMenuView({id: 1, season: 'Zima', mealMap: {Zupy: [{id: 1, name: 'Żurek'}]}}),
  aMenuView({id: 2, season: 'Wiosna'}),
  aMenuView({id: 3, season: 'Lato'}),
  aMenuView({id: 4, season: 'Jesień'}),
];

async function openMenuPage(totalElements = 2): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/menu', {
    session: aSession({role: 'admin', restaurantId: 'null'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('GET', '/menu/ingredient/').reply(200, [{id: 1, name: 'Mąka'}, {id: 2, name: 'Ziemniaki'}]);
      replies.on('POST', MEAL_LIST).reply(200, {totalElements, meals: [ZUREK, PIEROGI]});
      replies.on('GET', '/menu/all').reply(200, MENUS);
      replies.on('GET', '/menu/type/').reply(200, [{id: 1, name: 'Zupy'}, {id: 2, name: 'Dania główne'}]);
      replies.on('GET', '/menu/unit/').reply(200, [{id: 1, name: 'g'}, {id: 2, name: 'ml'}]);
    },
  });
  return backend;
}

async function openMealDialog(user: User): Promise<FakeBackend> {
  const backend = await openMenuPage();
  backend.on('GET', '/menu/meal/info/1').reply(200, aMealInfo({
    ingredients: [anIngredientView({id: 1, name: 'Mąka'}), anIngredientView({id: 2, name: 'Ziemniaki', amount: 200})],
  }));
  await user.click(screen.getByRole('button', {name: 'Edytuj: Żurek'}));
  await backend.settled();
  return backend;
}

/** The part of the page under a season menu's heading. */
function seasonMenu(heading: string): ReturnType<typeof within> {
  return within(screen.getByRole('heading', {name: heading}).parentElement!);
}

function bodies(backend: FakeBackend): unknown[] {
  return backend.requests('POST', MEAL_LIST).map(request => request.body);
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

async function sortByPrice(user: User, backend: FakeBackend): Promise<void> {
  await user.click(screen.getByRole('columnheader', {name: 'Cena'}));
  await backend.settled();
}

async function confirmRemoval(user: User, backend: FakeBackend): Promise<void> {
  await user.click(screen.getByRole('button', {name: 'Usuń: Żurek'}));
  await user.click(screen.getByRole('button', {name: 'Tak'}));
  await backend.settled();
}

/** Opens a type's panel in a season menu unless it is open already. */
async function openPanel(user: User, heading: string, type: string): Promise<void> {
  const header = seasonMenu(heading).getByRole('button', {name: type});
  if (header.getAttribute('aria-expanded') !== 'true') {
    await user.click(header);
  }
}

describe('Menu management page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names each meal\'s actions after the meal', async () => {
    await openMenuPage();

    const actions = ['Zobacz pełne informacje: Żurek', 'Edytuj: Żurek', 'Usuń: Żurek']
      .filter(name => screen.queryByRole('button', {name}) !== null);
    expect(actions).toEqual(['Zobacz pełne informacje: Żurek', 'Edytuj: Żurek', 'Usuń: Żurek']);
  });

  it('names the type filter in Polish', async () => {
    await openMenuPage();

    expect(screen.queryByRole('combobox', {name: 'Typ'})).not.toBeNull();
  });

  it('names a season menu\'s remove and add buttons after the meal and the type', async () => {
    const user = userEvent.setup();
    await openMenuPage();

    await openPanel(user, 'Menu zimowe', 'Zupy');

    const winter = seasonMenu('Menu zimowe');
    expect(winter.queryByRole('button', {name: 'Usuń z menu: Żurek'})).not.toBeNull();
    expect(winter.queryByRole('button', {name: 'Dodaj do menu: Zupy'})).not.toBeNull();
  });

  it('names the meal types dialog\'s buttons', async () => {
    const user = userEvent.setup();
    await openMenuPage();

    await user.click(screen.getByRole('button', {name: 'Dodaj nowy typ dań'}));

    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.queryByRole('button', {name: 'Zmień nazwę typu: Zupy'})).not.toBeNull();
    expect(dialog.queryByRole('button', {name: 'Dodaj typ'})).not.toBeNull();
  });

  it('names the meal dialog\'s type list by its label and describes the meal\'s picture', async () => {
    const user = userEvent.setup();

    await openMealDialog(user);

    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.queryByRole('combobox', {name: 'Typ posiłku'})).not.toBeNull();
    expect(dialog.queryByRole('img', {name: 'Aktualne zdjęcie posiłku'})).not.toBeNull();
  });

  it('names each ingredient\'s unit list and numbers its remove button', async () => {
    const user = userEvent.setup();

    await openMealDialog(user);

    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getAllByRole('combobox', {name: 'Jednostka'}).length).toBe(2);
    expect(dialog.queryByRole('button', {name: 'Usuń składnik 1'})).not.toBeNull();
    expect(dialog.queryByRole('button', {name: 'Usuń składnik 2'})).not.toBeNull();
  });

  it('numbers a new ingredient\'s remove button after the meal\'s ingredients', async () => {
    const user = userEvent.setup();
    await openMealDialog(user);

    await user.click(within(screen.getByRole('dialog')).getByRole('button', {name: 'Dodaj składnik'}));

    expect(within(screen.getByRole('dialog')).queryByRole('button', {name: 'Usuń składnik 3'})).not.toBeNull();
  });

  it('describes the preview of a chosen picture', async () => {
    const user = userEvent.setup();
    await openMealDialog(user);

    await user.upload(within(screen.getByRole('dialog')).getByLabelText('Zdjęcie posiłku'), new File(['jpg'], 'zurek.jpg', {type: 'image/jpeg'}));

    expect(await screen.findByRole('img', {name: 'Podgląd wybranego zdjęcia'})).not.toBeNull();
  });

  it('lists the meals the backend sends with their types and prices', async () => {
    await openMenuPage();

    const rows = ['Żurek', 'Pierogi ruskie'].map(name => {
      const row = within(screen.getByRole('row', {name: new RegExp(name)}));
      return [row.getByRole('rowheader'), ...row.getAllByRole('cell').slice(0, 3)].map(cell => cell.textContent?.replace(/\s+/g, ' ').trim());
    });
    expect(rows).toEqual([['1', 'Zupy', 'Żurek', '18,50 zł'], ['2', 'Dania główne', 'Pierogi ruskie', '24,00 zł']]);
  });

  // BUG? The first request goes out before the page number is set, so it asks for page null (NaN in JSON); the backend reads it as 0.
  it('asks for all meals, unsorted, with no page number when it opens', async () => {
    const backend = await openMenuPage();

    expect(bodies(backend)).toEqual([{typeId: null, sortEvent: null, pageNr: null}]);
  });

  it('searches by meal name and type', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage();

    await user.type(screen.getByPlaceholderText('Nazwa dania bądź napoju'), 'Żur');
    const typeFilter = screen.getByRole('combobox', {name: 'Typ'});
    await user.selectOptions(typeFilter, within(typeFilter).getByRole('option', {name: 'Zupy'}));
    await user.click(screen.getByRole('button', {name: 'Szukaj'}));
    await backend.settled();

    expect(lastBody(backend)).toEqual({mealName: 'Żur', typeId: 1, sortEvent: null, pageNr: 0});
  });

  it('loads the page chosen in the pagination', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage(25);

    await goToPage(user, backend, '2');

    expect(lastBody(backend)).toEqual({...FIRST_REQUEST, pageNr: 1});
    expect(currentPage()).toBe('2');
  });

  it('sorts by price ascending, then descending, then not at all', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage();

    await sortByPrice(user, backend);
    await sortByPrice(user, backend);
    await sortByPrice(user, backend);

    expect(bodies(backend).map(body => (body as {sortEvent: unknown}).sortEvent))
      .toEqual([null, PRICE_SORT, {column: 'price', direction: 1}, {column: 'price', direction: 2}]);
  });

  it('sorts by type', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage();

    await user.click(screen.getByRole('columnheader', {name: 'Typ'}));
    await backend.settled();

    expect((lastBody(backend) as {sortEvent: unknown}).sortEvent).toEqual({column: 'type', direction: 0});
  });

  // BUG? Only the sort request carries the sort; paging (and searching) ask for unsorted meals while the column keeps its arrow.
  it('drops the sort when another page is loaded', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage(25);
    await sortByPrice(user, backend);

    await goToPage(user, backend, '2');

    expect(lastBody(backend)).toEqual({...FIRST_REQUEST, pageNr: 1});
    expect(screen.getByRole('columnheader', {name: 'Cena'}).getAttribute('aria-sort')).toBe('ascending');
  });

  // BUG? A search asks for the first page but leaves the pagination on the page shown before.
  it('leaves the pagination on the previous page after a search', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage(25);
    await goToPage(user, backend, '2');

    await user.click(screen.getByRole('button', {name: 'Szukaj'}));
    await backend.settled();

    expect(lastBody(backend)).toEqual(FIRST_REQUEST);
    expect(currentPage()).toBe('2');
  });

  // BUG? Reset clears the filters but asks for the page shown instead of the first.
  it('asks for the page shown instead of the first on Reset', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage(25);
    await user.type(screen.getByPlaceholderText('Nazwa dania bądź napoju'), 'Żur');
    await goToPage(user, backend, '2');

    await user.click(screen.getByRole('button', {name: 'Reset'}));
    await backend.settled();

    expect(lastBody(backend)).toEqual({mealName: null, typeId: null, sortEvent: null, pageNr: 1});
  });

  // BUG? Reset asks for unsorted meals but the sorted column keeps its arrow.
  it('keeps the sort arrow on Reset although the meals come unsorted', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage();
    await sortByPrice(user, backend);

    await user.click(screen.getByRole('button', {name: 'Reset'}));
    await backend.settled();

    expect((lastBody(backend) as {sortEvent: unknown}).sortEvent).toBeNull();
    expect(screen.getByRole('columnheader', {name: 'Cena'}).getAttribute('aria-sort')).toBe('ascending');
  });

  it('opens the meal dialog from a row', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage();
    backend.on('GET', '/menu/meal/info/1').reply(200, aMealInfo());

    await user.click(screen.getByRole('button', {name: 'Zobacz pełne informacje: Żurek'}));
    await backend.settled();

    expect(within(screen.getByRole('dialog')).queryByRole('heading', {name: 'Dodaj/Edytuj posiłek'})).not.toBeNull();
  });

  it('asks for confirmation before removing a meal', async () => {
    const user = userEvent.setup();
    await openMenuPage();

    await user.click(screen.getByRole('button', {name: 'Usuń: Żurek'}));

    expect(within(screen.getByRole('dialog')).queryByRole('heading', {name: 'Czy usunąć posiłek o identyfikatorze 1?'})).not.toBeNull();
  });

  it('removes the meal after confirmation and takes it off the list', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage();
    backend.on('DELETE', '/menu/meal/1').reply(200, null);

    await confirmRemoval(user, backend);

    expect(backend.requests('DELETE', '/menu/meal/1').length).toBe(1);
    expect(screen.queryByRole('row', {name: /Żurek/})).toBeNull();
    expect(screen.queryByRole('row', {name: /Pierogi ruskie/})).not.toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the meal when the removal is cancelled', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage();

    await user.click(screen.getByRole('button', {name: 'Usuń: Żurek'}));
    await user.click(screen.getByRole('button', {name: 'Anuluj'}));
    await backend.settled();

    expect(backend.requests('DELETE', '/menu/meal/1')).toEqual([]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  // BUG? A refused removal leaves the dialog open with nothing but its question and buttons.
  it('says nothing when the backend refuses the removal', async () => {
    const user = userEvent.setup();
    const backend = await openMenuPage();
    backend.on('DELETE', '/menu/meal/1').reply(404, {meal: 'POsiłek o podanym identyfikatorze nie istnieje'});

    await confirmRemoval(user, backend);

    expect(screen.getByRole('dialog').textContent?.replace(/\s+/g, '')).toBe('Czyusunąćposiłekoidentyfikatorze1?TakAnuluj');
  });
});
