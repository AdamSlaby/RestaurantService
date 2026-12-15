import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aGood, anInvoice, anInvoiceShortInfo, InvoiceViewReply} from '../../../../testing/builders/invoice';
import {aRestaurantShortInfo} from '../../../../testing/builders/restaurant-short-info';
import {aSession, StoredSession} from '../../../../testing/builders/session';
import {FakeBackend} from '../../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

const NR = 'FV/12/2026';
const OTHER_NR = 'FV/11/2026';
const INVOICE = `/supply/invoice/?nr=${NR}`;
const ADD_INVOICE = '/supply/invoice/';
const INVOICE_LIST = '/supply/invoice/list';
const MANAGER = aSession({role: 'manager', restaurantId: '1'});

const FLOUR = {ingredientId: 1, quantity: 10, unitId: 1, unitNetPrice: 3, discount: 0, netPrice: 30, taxType: 'C', taxPrice: 1.5};
const POTATOES = {ingredientId: 2, quantity: 20, unitId: 2, unitNetPrice: 1.5, discount: 2, netPrice: 28, taxType: 'B', taxPrice: 2.24};
const SELLER_ADDRESS = {city: 'Wieliczka', street: 'Długa', houseNr: '5', flatNr: '2', postcode: '32-020'};
const BUYER_ADDRESS = {city: 'Kraków', street: 'Floriańska', houseNr: '10', flatNr: '1', postcode: '31-019'};

const SAVED_INVOICE = {
  nr: NR,
  restaurantId: '1',
  date: '2026-12-14T00:00:00.000Z',
  sellerName: 'Hurtownia Smak',
  buyerName: 'Restauracja Floriańska',
  sellerAddress: SELLER_ADDRESS,
  buyerAddress: BUYER_ADDRESS,
  sellerNip: '1234563218',
  buyerNip: '5260250274',
  completionDate: '2026-12-15T00:00:00.000Z',
  price: 61.5,
  goods: [FLOUR, POTATOES],
};

function anInvoiceWithTwoGoods(overrides: Partial<InvoiceViewReply> = {}): InvoiceViewReply {
  return anInvoice({nr: NR, goods: [aGood({id: 1, ...FLOUR, taxType: 'C'}), aGood({id: 2, ...POTATOES, taxType: 'B'})], ...overrides});
}

async function openInvoicesPage(session: StoredSession = MANAGER, invoice = anInvoiceWithTwoGoods()): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/invoices', {
    session,
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('POST', INVOICE_LIST).reply(200, {totalElements: 2, invoices: [
        anInvoiceShortInfo({nr: NR}),
        anInvoiceShortInfo({nr: OTHER_NR, date: '2026-11-30', sellerName: 'Piekarnia Rogal', price: 120}),
      ]});
    },
  });
  backend.on('GET', '/supply/unit/').reply(200, [{id: 1, name: 'kg'}, {id: 2, name: 'szt'}]);
  backend.on('GET', '/menu/ingredient/map').reply(200, {1: 'Mąka', 2: 'Ziemniaki'});
  backend.on('GET', INVOICE).reply(200, invoice);
  backend.on('GET', `/supply/invoice/?nr=${OTHER_NR}`).reply(200, anInvoice({
    nr: OTHER_NR, date: '2026-11-30', sellerName: 'Piekarnia Rogal', price: 120, goods: [aGood()],
  }));
  return backend;
}

async function openInvoice(user: User, backend: FakeBackend, nr = NR): Promise<void> {
  await user.click(screen.getByRole('button', {name: `Edytuj fakturę ${nr}`}));
  await backend.settled();
}

async function openNewInvoice(user: User, backend: FakeBackend): Promise<void> {
  await user.click(screen.getByRole('button', {name: 'Dodaj nową fakturę'}));
  await backend.settled();
  // The form empties itself 100 ms after a new invoice is started (B9), wiping anything typed before.
  await new Promise(resolve => setTimeout(resolve, 150));
}

async function save(user: User, backend: FakeBackend): Promise<void> {
  await user.click(screen.getByRole('button', {name: 'Zapisz'}));
  await backend.settled();
}

function savedBodies(backend: FakeBackend, method: 'POST' | 'PUT' = 'PUT', path = INVOICE): unknown[] {
  return backend.requests(method, path).map(request => request.body);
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

async function replace(user: User, field: HTMLElement, value: string): Promise<void> {
  await user.clear(field);
  await user.type(field, value);
}

async function choose(user: User, listName: string, option: string): Promise<void> {
  const list = screen.getByRole('combobox', {name: listName});
  await user.selectOptions(list, within(list).getByRole('option', {name: option}));
}

interface GoodValues {
  ingredient: string;
  quantity: string;
  unit: string;
  unitNetPrice: string;
  discount: string;
  netPrice: string;
  taxType: string;
}

const NEW_FLOUR: GoodValues = {ingredient: 'Mąka', quantity: '10', unit: 'kg', unitNetPrice: '3', discount: '0', netPrice: '30', taxType: 'C'};

/** Adds a good with "Dodaj nowy towar" and fills it in; `n` is its number on the invoice, an empty tax type is left unchosen. */
async function addGood(user: User, n: number, values: GoodValues): Promise<void> {
  await user.click(screen.getByRole('button', {name: 'Dodaj nowy towar'}));
  await user.type(screen.getByRole('combobox', {name: `Nazwa towaru ${n}`}), values.ingredient);
  await replace(user, screen.getByRole('spinbutton', {name: `Ilość towaru ${n}`}), values.quantity);
  await choose(user, `Jednostka miary towaru ${n}`, values.unit);
  await replace(user, screen.getByRole('spinbutton', {name: `Cena jednostkowa towaru netto ${n}`}), values.unitNetPrice);
  await replace(user, screen.getByRole('spinbutton', {name: `Rabat towaru ${n}`}), values.discount);
  await replace(user, screen.getByRole('spinbutton', {name: `Cena netto towaru ${n}`}), values.netPrice);
  if (values.taxType !== '') {
    await choose(user, `Typ opodatkowania towaru ${n}`, values.taxType);
  }
}

interface InvoiceValues {
  nr: string;
  date: string;
  completionDate: string;
  price: string;
  sellerName: string;
  sellerNip: string;
  sellerCity: string;
  sellerStreet: string;
  sellerHouseNr: string;
  sellerFlatNr: string;
  sellerPostcode: string;
  buyerName: string;
  buyerNip: string;
  buyerCity: string;
  buyerStreet: string;
  buyerHouseNr: string;
  buyerFlatNr: string;
  buyerPostcode: string;
}

const NEW_INVOICE: InvoiceValues = {
  nr: 'FV/1/2027',
  date: '2026-12-14',
  completionDate: '2026-12-15',
  price: '61.5',
  sellerName: 'Hurtownia Smak',
  sellerNip: '1234563218',
  sellerCity: 'Wieliczka',
  sellerStreet: 'Długa',
  sellerHouseNr: '5',
  sellerFlatNr: '2',
  sellerPostcode: '32-020',
  buyerName: 'Restauracja Floriańska',
  buyerNip: '5260250274',
  buyerCity: 'Kraków',
  buyerStreet: 'Floriańska',
  buyerHouseNr: '10',
  buyerFlatNr: '1',
  buyerPostcode: '31-019',
};

/** Each field's visible label and, for labels the seller and the buyer share, which of the two. */
const FIELDS: Record<keyof InvoiceValues, [string, number]> = {
  nr: ['Numer faktury', 0],
  date: ['Data wystawienia faktury', 0],
  completionDate: ['Data realizacji faktury', 0],
  price: ['Cena brutto faktury', 0],
  sellerName: ['Nazwa sprzedawcy', 0],
  sellerNip: ['Numer NIP sprzedawcy', 0],
  sellerCity: ['Miasto', 0],
  sellerStreet: ['Ulica:', 0],
  sellerHouseNr: ['Numer domu:', 0],
  sellerFlatNr: ['Numer mieszkania:', 0],
  sellerPostcode: ['Kod pocztowy:', 0],
  buyerName: ['Nazwa kupca', 0],
  buyerNip: ['Numer NIP kupca', 0],
  buyerCity: ['Miasto', 1],
  buyerStreet: ['Ulica:', 1],
  buyerHouseNr: ['Numer domu:', 1],
  buyerFlatNr: ['Numer mieszkania:', 1],
  buyerPostcode: ['Kod pocztowy:', 1],
};

function field(name: keyof InvoiceValues): HTMLInputElement {
  const [label, index] = FIELDS[name];
  return screen.getAllByLabelText(label)[index] as HTMLInputElement;
}

/** Fills the invoice's own fields; an empty value leaves the field empty. */
async function fillInvoice(user: User, values: InvoiceValues): Promise<void> {
  const names = (Object.keys(values) as (keyof InvoiceValues)[]).filter(name => values[name] !== '');
  for (const name of names) {
    await user.type(field(name), values[name]);
  }
}

async function fillNewInvoice(user: User, backend: FakeBackend): Promise<void> {
  await openNewInvoice(user, backend);
  await fillInvoice(user, NEW_INVOICE);
  await addGood(user, 1, NEW_FLOUR);
}

interface Rule {
  field: string;
  problem: string;
  values: InvoiceValues;
  message: string;
}

function partyRules(party: 'seller' | 'buyer', nipRequired: string, nipInvalid: string, nameRequired: string): Rule[] {
  const rule = (field: string, problem: string, name: keyof InvoiceValues, value: string, message: string): Rule =>
    ({field: `${party}'s ${field}`, problem, values: {...NEW_INVOICE, [name]: value}, message});
  return [
    rule('name', 'missing', `${party}Name`, '', nameRequired),
    rule('NIP', 'missing', `${party}Nip`, '', nipRequired),
    rule('NIP', 'nine digits', `${party}Nip`, '123456321', nipInvalid),
    rule('city', 'missing', `${party}City`, '', 'Miasto jest wymagane'),
    rule('city', 'one with a digit', `${party}City`, 'Kraków2', 'Miasto jest nieprawidłowe'),
    rule('street', 'missing', `${party}Street`, '', 'Nazwa ulicy jest wymagana'),
    rule('street', 'too short', `${party}Street`, 'Dł', 'Nazwa ulicy jest nieprawidłowa'),
    rule('house number', 'missing', `${party}HouseNr`, '', 'Numer domu jest wymagany'),
    rule('house number', '0', `${party}HouseNr`, '0', 'Numer domu jest nieprawidłowy'),
    rule('flat number', 'missing', `${party}FlatNr`, '', 'Numer mieszkania jest wymagany'),
    rule('flat number', '0', `${party}FlatNr`, '0', 'Numer mieszkania jest nieprawidłowy'),
    rule('postcode', 'missing', `${party}Postcode`, '', 'Kod pocztowy jest wymagany'),
    rule('postcode', 'without the hyphen', `${party}Postcode`, '31147', 'Kod pocztowy jest nieprawidłowy'),
  ];
}

const RULES: Rule[] = [
  {field: 'number', problem: 'missing', values: {...NEW_INVOICE, nr: ''}, message: 'Numer faktury jest wymagany'},
  {field: 'issue date', problem: 'missing', values: {...NEW_INVOICE, date: ''}, message: 'Data wystawienia faktury jest wymagana'},
  {field: 'completion date', problem: 'missing', values: {...NEW_INVOICE, completionDate: ''}, message: 'Data realizacji faktury jest wymagana'},
  {field: 'gross price', problem: 'missing', values: {...NEW_INVOICE, price: ''}, message: 'Cena brutto faktury jest wymagany'},
  {field: 'gross price', problem: 'negative', values: {...NEW_INVOICE, price: '-1'}, message: 'Cena brutto faktury nie może być liczbą ujemną'},
  ...partyRules('seller', 'Numer NIP sprzedawcy jest wymagana', 'Numer NIP sprzedawcy jest nieprawidłowy', 'Nazwa sprzedawcy jest wymagana'),
  ...partyRules('buyer', 'Numer NIP kupca jest wymagany', 'Numer NIP kupca jest nieprawidłowy', 'Nazwa kupca jest wymagana'),
];

const TAX_RATES: [string, string][] = [['A', '23'], ['B', '8'], ['C', '5'], ['D', '0'], ['E', '0']];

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

  it('shows the invoice\'s number, restaurant and gross price', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();

    await openInvoice(user, backend);

    expect([field('nr').value, field('price').value]).toEqual([NR, '61.5']);
    expect(screen.getByText('Lokal').nextElementSibling?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Kraków, ul Floriańska');
  });

  it('shows the issue and completion days the backend sends, in every timezone', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();

    await openInvoice(user, backend);

    expect([field('date').value, field('completionDate').value]).toEqual(['2026-12-14', '2026-12-15']);
  });

  it('shows the seller\'s and the buyer\'s names, NIP numbers and addresses', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();

    await openInvoice(user, backend);

    const parties = (['seller', 'buyer'] as const).map(party =>
      (['Name', 'Nip', 'City', 'Street', 'HouseNr', 'FlatNr', 'Postcode'] as const).map(part => field(`${party}${part}`).value));
    expect(parties).toEqual([
      ['Hurtownia Smak', '1234563218', 'Wieliczka', 'Długa', '5', '2', '32-020'],
      ['Restauracja Floriańska', '5260250274', 'Kraków', 'Floriańska', '10', '1', '31-019'],
    ]);
  });

  it('sends the whole invoice with its days unchanged when it is saved', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await save(user, backend);

    expect(savedBodies(backend)).toEqual([SAVED_INVOICE]);
  });

  it('confirms that the invoice was saved', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await save(user, backend);

    expect(screen.queryByText('Dane zostały zaktualizowane')).not.toBeNull();
  });

  it('leaves a removed good out of the saved invoice', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await user.click(screen.getByRole('button', {name: 'Usuń towar 1'}));
    await save(user, backend);

    expect(savedBodies(backend)).toEqual([{...SAVED_INVOICE, goods: [POTATOES]}]);
  });

  it('sends the id of the ingredient whose name is typed for a good', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await replace(user, screen.getByRole('combobox', {name: 'Nazwa towaru 1'}), 'Ziemniaki');
    await save(user, backend);

    expect(savedBodies(backend)).toEqual([{...SAVED_INVOICE, goods: [{...FLOUR, ingredientId: 2}, POTATOES]}]);
  });

  it('sends a good added to the invoice', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await addGood(user, 3, NEW_FLOUR);
    await save(user, backend);

    expect(savedBodies(backend)).toEqual([{...SAVED_INVOICE, goods: [FLOUR, POTATOES, FLOUR]}]);
  });

  TAX_RATES.forEach(([taxType, tax]) => {
    it(`fills in a VAT of ${tax} for tax type ${taxType} on a net price of 100`, async () => {
      const user = userEvent.setup();
      const backend = await openInvoicesPage();
      await openInvoice(user, backend);
      await addGood(user, 3, {...NEW_FLOUR, netPrice: '100', taxType: ''});
      await replace(user, screen.getByRole('spinbutton', {name: 'Kwota podatku Vat towaru 3'}), '7');

      await choose(user, 'Typ opodatkowania towaru 3', taxType);

      expect(valueOf('spinbutton', 'Kwota podatku Vat towaru 3')).toBe(tax);
    });
  });

  it('shows the backend\'s message under the field it rejects', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(400, {sellerNip: 'Podany nip jest nieprawidłowy'});
    await openInvoice(user, backend);

    await save(user, backend);

    expect(screen.queryByText('Podany nip jest nieprawidłowy')).not.toBeNull();
  });

  it('shows the backend\'s message under the good\'s field it rejects', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(400, {'goods[1].unitId': 'Jednostka o podanym identyfikatorze nie istnieje'});
    await openInvoice(user, backend);

    await save(user, backend);

    expect(screen.queryByText('Jednostka o podanym identyfikatorze nie istnieje')).not.toBeNull();
  });

  it('shows the form error when the backend rejects the invoice', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(400, {sellerNip: 'Podany nip jest nieprawidłowy'});
    await openInvoice(user, backend);

    await save(user, backend);

    expect(screen.queryByText('Formularz zawiera błędy')).not.toBeNull();
  });

  RULES.forEach(rule => {
    it(`shows a message and sends nothing when a new invoice's ${rule.field} is ${rule.problem}`, async () => {
      const user = userEvent.setup();
      const backend = await openInvoicesPage();
      await openNewInvoice(user, backend);

      await fillInvoice(user, rule.values);
      await addGood(user, 1, NEW_FLOUR);
      await save(user, backend);

      expect(screen.queryByText(rule.message)).not.toBeNull();
      expect(backend.requests('POST', ADD_INVOICE)).toEqual([]);
    });
  });

  it('shows a message and sends nothing when a new invoice has no goods', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    await openNewInvoice(user, backend);

    await fillInvoice(user, NEW_INVOICE);
    await save(user, backend);

    expect(screen.queryByText('Lista towarów na fakturze nie może być pusta')).not.toBeNull();
    expect(backend.requests('POST', ADD_INVOICE)).toEqual([]);
  });

  it('sends a new invoice with its days, seller, buyer and goods', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('POST', ADD_INVOICE).reply(200, null);

    await fillNewInvoice(user, backend);
    await save(user, backend);

    expect(savedBodies(backend, 'POST', ADD_INVOICE)).toEqual([{...SAVED_INVOICE, nr: 'FV/1/2027', goods: [FLOUR]}]);
  });

  it('confirms that a new invoice was saved', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('POST', ADD_INVOICE).reply(200, null);

    await fillNewInvoice(user, backend);
    await save(user, backend);

    expect(screen.queryByText('Dane zostały zaktualizowane')).not.toBeNull();
  });

  it('shows the backend\'s message when a new invoice\'s number is taken', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('POST', ADD_INVOICE).reply(400, {nr: 'Faktura o podanym numerze już istnieje'});

    await fillNewInvoice(user, backend);
    await save(user, backend);

    expect(screen.queryByText('Faktura o podanym numerze już istnieje')).not.toBeNull();
  });

  // BUG? The invoice list is not loaded again after a save, so a changed number, seller or price shows only after reloading the page.
  it('does not load the invoice list again after an invoice is saved', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await save(user, backend);

    expect(backend.requests('POST', INVOICE_LIST).length).toBe(1);
  });

  // BUG? A saved new invoice stays a new-invoice form, so saving again sends it a second time.
  it('sends a new invoice again when the saved form is saved again', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('POST', ADD_INVOICE).reply(200, null);
    await fillNewInvoice(user, backend);
    await save(user, backend);

    await save(user, backend);

    expect(backend.requests('POST', ADD_INVOICE).length).toBe(2);
  });

  // BUG? "Zapisz" stays enabled while saving, so a double click sends the new invoice twice.
  it('sends a new invoice twice when Zapisz is clicked twice in quick succession', async () => {
    const user = userEvent.setup({delay: null});
    const backend = await openInvoicesPage();
    backend.on('POST', ADD_INVOICE).reply(200, null);
    await fillNewInvoice(user, backend);

    await user.dblClick(screen.getByRole('button', {name: 'Zapisz'}));
    await backend.settled();

    expect(backend.requests('POST', ADD_INVOICE).length).toBe(2);
  });

  // BUG? A new invoice's form is emptied only 100 ms after it opens, so the invoice viewed before stays in it meanwhile.
  it('keeps the invoice viewed before in the form for a moment when a new invoice is started', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    await openInvoice(user, backend);

    await user.click(screen.getByRole('button', {name: 'Dodaj nową fakturę'}));

    expect(field('nr').value).toBe(NR);
  });

  // BUG? The confirmation stays when another invoice is opened in the same form.
  it('keeps the confirmation when another invoice is opened', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);
    await save(user, backend);

    await openInvoice(user, backend, OTHER_NR);

    expect(field('nr').value).toBe(OTHER_NR);
    expect(screen.queryByText('Dane zostały zaktualizowane')).not.toBeNull();
  });

  // BUG? The backend's messages stay when another invoice is opened, shown under that invoice's fields.
  it('keeps the backend\'s message when another invoice is opened', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(400, {sellerNip: 'Podany nip jest nieprawidłowy'});
    await openInvoice(user, backend);
    await save(user, backend);

    await openInvoice(user, backend, OTHER_NR);

    expect(field('nr').value).toBe(OTHER_NR);
    expect(screen.queryByText('Podany nip jest nieprawidłowy')).not.toBeNull();
  });

  // BUG? The seller's postcode shows the backend's flat-number message (`sellerAddress.flatNr`), never its own.
  it('does not show the backend\'s message for the seller\'s postcode', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(400, {'sellerAddress.postcode': 'Kod pocztowy jest nieprawidłowy'});
    await openInvoice(user, backend);

    await save(user, backend);

    expect(screen.queryByText('Formularz zawiera błędy')).not.toBeNull();
    expect(screen.queryByText('Kod pocztowy jest nieprawidłowy')).toBeNull();
  });

  // BUG? The backend names a good's ingredient `goods[i].ingredientId`; the form looks for `goods[i].ingredient`.
  it('does not show the backend\'s message for a good\'s ingredient', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(400, {'goods[0].ingredientId': 'Identyfikator składnika nie może być liczbą ujemną'});
    await openInvoice(user, backend);

    await save(user, backend);

    expect(screen.queryByText('Formularz zawiera błędy')).not.toBeNull();
    expect(screen.queryByText('Identyfikator składnika nie może być liczbą ujemną')).toBeNull();
  });

  // BUG? An unknown ingredient is rejected under `ingredientId`, which the form does not show.
  it('does not show the backend\'s message for an unknown ingredient', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(404, {ingredientId: 'Składnik o podanym identyfikatorze nie istnieje'});
    await openInvoice(user, backend);

    await save(user, backend);

    expect(screen.queryByText('Formularz zawiera błędy')).not.toBeNull();
    expect(screen.queryByText('Składnik o podanym identyfikatorze nie istnieje')).toBeNull();
  });

  // BUG? A missing restaurant is rejected under `restaurantId`, which the form does not show.
  it('does not show the backend\'s message for the restaurant', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(400, {restaurantId: 'Identyfikator restauracji nie może być pusty'});
    await openInvoice(user, backend);

    await save(user, backend);

    expect(screen.queryByText('Formularz zawiera błędy')).not.toBeNull();
    expect(screen.queryByText('Identyfikator restauracji nie może być pusty')).toBeNull();
  });

  // BUG? A new invoice needs one restaurant, but an admin seeing all restaurants can start one and saves it without a restaurant.
  it('offers a new invoice to an admin seeing all restaurants', async () => {
    await openInvoicesPage(aSession({role: 'admin', restaurantId: 'null'}));

    expect((screen.getByRole('button', {name: 'Dodaj nową fakturę'}) as HTMLButtonElement).disabled).toBe(false);
  });

  // BUG? An invoice edited while an admin sees all restaurants is sent without a restaurant, which the backend refuses.
  it('saves an edited invoice without a restaurant when an admin sees all restaurants', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage(aSession({role: 'admin', restaurantId: 'null'}));
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await save(user, backend);

    expect(savedBodies(backend)).toEqual([{...SAVED_INVOICE, restaurantId: null}]);
  });

  // BUG? An edited invoice is saved under the chosen restaurant instead of the one it belongs to.
  it('saves an edited invoice under the chosen restaurant instead of its own', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage(MANAGER, anInvoiceWithTwoGoods({restaurantId: 2}));
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await save(user, backend);

    expect(savedBodies(backend)).toEqual([SAVED_INVOICE]);
  });

  // BUG? The VAT is not rounded to the grosz; the backend refuses more than two decimals.
  it('fills in the VAT unrounded', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    await openInvoice(user, backend);

    await addGood(user, 3, {...NEW_FLOUR, netPrice: '12.34', taxType: 'A'});

    expect(valueOf('spinbutton', 'Kwota podatku Vat towaru 3')).toBe('2.8382');
  });

  // BUG? The VAT is filled in only when the tax type is chosen, so a later net price keeps the old VAT.
  it('keeps the VAT when the net price changes after the tax type is chosen', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    await openInvoice(user, backend);
    await addGood(user, 3, {...NEW_FLOUR, netPrice: '100', taxType: 'A'});

    await replace(user, screen.getByRole('spinbutton', {name: 'Cena netto towaru 3'}), '200');

    expect(valueOf('spinbutton', 'Kwota podatku Vat towaru 3')).toBe('23');
  });

  // BUG? A good renamed to an ingredient not in the list keeps its previous ingredient, without a word.
  it('sends a good\'s previous ingredient when its name is changed to one not in the list', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await replace(user, screen.getByRole('combobox', {name: 'Nazwa towaru 1'}), 'Cukier');
    await save(user, backend);

    expect(savedBodies(backend)).toEqual([SAVED_INVOICE]);
  });

  // BUG? A new good named after an ingredient not in the list is sent with ingredient id -1.
  it('sends a new good whose name is not in the list with ingredient id -1', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);

    await addGood(user, 3, {...NEW_FLOUR, ingredient: 'Cukier'});
    await save(user, backend);

    expect(savedBodies(backend)).toEqual([{...SAVED_INVOICE, goods: [FLOUR, POTATOES, {...FLOUR, ingredientId: -1}]}]);
  });

  // BUG? After the number is changed and saved, the next save still addresses the old number.
  it('saves a renumbered invoice again under its old number', async () => {
    const user = userEvent.setup();
    const backend = await openInvoicesPage();
    backend.on('PUT', INVOICE).reply(200, null);
    await openInvoice(user, backend);
    await replace(user, field('nr'), 'FV/12/2026/K');
    await save(user, backend);

    await save(user, backend);

    expect(savedBodies(backend)).toEqual([{...SAVED_INVOICE, nr: 'FV/12/2026/K'}, {...SAVED_INVOICE, nr: 'FV/12/2026/K'}]);
  });
});
