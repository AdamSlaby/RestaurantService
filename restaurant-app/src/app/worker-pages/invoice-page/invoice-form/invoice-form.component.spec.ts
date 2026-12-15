import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aGood, anInvoice, anInvoiceShortInfo} from '../../../../testing/builders/invoice';
import {aRestaurantShortInfo} from '../../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../../testing/builders/session';
import {FakeBackend} from '../../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

const NR = 'FV/12/2026';

async function openInvoicesPage(): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/invoices', {
    session: aSession({role: 'manager', restaurantId: '1'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('POST', '/supply/invoice/list').reply(200, {totalElements: 1, invoices: [anInvoiceShortInfo({nr: NR})]});
    },
  });
  backend.on('GET', '/supply/unit/').reply(200, [{id: 1, name: 'kg'}, {id: 2, name: 'szt'}]);
  backend.on('GET', '/menu/ingredient/map').reply(200, {1: 'Mąka', 2: 'Ziemniaki'});
  backend.on('GET', `/supply/invoice/?nr=${NR}`).reply(200, anInvoice({nr: NR, goods: [
    aGood({id: 1, ingredientId: 1, quantity: 10, unitId: 1, unitNetPrice: 3, discount: 0, netPrice: 30, taxType: 'C', taxPrice: 1.5}),
    aGood({id: 2, ingredientId: 2, quantity: 20, unitId: 2, unitNetPrice: 1.5, discount: 2, netPrice: 28, taxType: 'B', taxPrice: 2.24}),
  ]}));
  return backend;
}

async function openInvoice(user: User, backend: FakeBackend): Promise<void> {
  await user.click(screen.getByRole('button', {name: `Edytuj fakturę ${NR}`}));
  await backend.settled();
}

function valueOf(role: 'combobox' | 'spinbutton', name: string): string {
  return (screen.getByRole(role, {name}) as HTMLInputElement).value;
}

function chosenIn(name: string): string | undefined {
  return within(screen.getByRole('combobox', {name})).getByRole('option', {selected: true}).textContent?.trim();
}

function shown(field: HTMLElement): string | undefined {
  return field instanceof HTMLSelectElement ? field.selectedOptions[0]?.textContent?.trim() : (field as HTMLInputElement).value;
}

describe('Invoice form', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names the button that closes the invoice details', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();

    await openInvoice(user, backend);

    expect(screen.queryByRole('button', {name: 'Zamknij detale faktury'})).not.toBeNull();
  });

  it('names the calendar buttons of the issue and completion dates', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();

    await openInvoice(user, backend);

    expect(screen.queryByRole('button', {name: 'Wybierz datę wystawienia faktury'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Wybierz datę realizacji faktury'})).not.toBeNull();
  });

  it('names each good\'s fields and remove button with the good\'s number', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();

    await openInvoice(user, backend);

    expect([
      valueOf('combobox', 'Nazwa towaru 2'),
      valueOf('spinbutton', 'Ilość towaru 2'),
      chosenIn('Jednostka miary towaru 2'),
      valueOf('spinbutton', 'Cena jednostkowa towaru netto 2'),
      valueOf('spinbutton', 'Rabat towaru 2'),
      valueOf('spinbutton', 'Cena netto towaru 2'),
      chosenIn('Typ opodatkowania towaru 2'),
      valueOf('spinbutton', 'Kwota podatku Vat towaru 2'),
    ]).toEqual(['Ziemniaki', '20', 'szt', '1.5', '2', '28', 'B', '2.24']);
    expect(screen.queryByRole('button', {name: 'Usuń towar 2'})).not.toBeNull();
  });

  it('links each good\'s visible labels to that good\'s own fields', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();

    await openInvoice(user, backend);

    expect([
      ...screen.getAllByLabelText('Nazwa towaru'),
      ...screen.getAllByLabelText('Ilość towaru'),
      ...screen.getAllByLabelText('Cena jednostkowa towaru netto'),
      ...screen.getAllByLabelText('Rabat'),
      ...screen.getAllByLabelText('Cena netto'),
      ...screen.getAllByLabelText('Typ opodatkowania'),
      ...screen.getAllByLabelText('Kwota podatku Vat'),
    ].map(shown)).toEqual(['Mąka', 'Ziemniaki', '10', '20', '3', '1.5', '0', '2', '30', '28', 'C', 'B', '1.5', '2.24']);
  });
});
