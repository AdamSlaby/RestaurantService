import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aMealInfo, aMealShortInfo, aMenuView, anIngredientView} from '../../../testing/builders/meal';
import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

const MEAL_LIST = '/menu/meal/list';
const ZUREK = aMealShortInfo({id: 1, type: 'Zupy', name: 'Żurek'});

const MENUS = [
  aMenuView({id: 1, season: 'Zima', mealMap: {Zupy: [{id: 1, name: 'Żurek'}]}}),
  aMenuView({id: 2, season: 'Wiosna'}),
  aMenuView({id: 3, season: 'Lato'}),
  aMenuView({id: 4, season: 'Jesień'}),
];

async function openMenuPage(): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/menu', {
    session: aSession({role: 'admin', restaurantId: 'null'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('GET', '/menu/ingredient/').reply(200, [{id: 1, name: 'Mąka'}, {id: 2, name: 'Ziemniaki'}]);
      replies.on('POST', MEAL_LIST).reply(200, {totalElements: 1, meals: [ZUREK]});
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
});
