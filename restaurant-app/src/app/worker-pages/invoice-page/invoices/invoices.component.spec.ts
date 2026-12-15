import {screen} from '@testing-library/angular';

import {anInvoiceShortInfo} from '../../../../testing/builders/invoice';
import {aRestaurantShortInfo} from '../../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../../testing/builders/session';
import {FakeBackend} from '../../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';

const INVOICE_LIST = '/supply/invoice/list';

async function openInvoicesPage(): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/invoices', {
    session: aSession({role: 'manager', restaurantId: '1'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('POST', INVOICE_LIST).reply(200, {totalElements: 2, invoices: [
        anInvoiceShortInfo({nr: 'FV/12/2026'}),
        anInvoiceShortInfo({nr: 'FV/11/2026', date: '2026-11-30', sellerName: 'Piekarnia Rogal', price: 120}),
      ]});
    },
  });
  return backend;
}

describe('Invoices page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names each invoice\'s actions after the invoice', async () => {
    await openInvoicesPage();

    expect(screen.queryByRole('button', {name: 'Zobacz detale faktury FV/11/2026'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Edytuj fakturę FV/11/2026'})).not.toBeNull();
  });

  it('names the issue-date filter\'s calendar button', async () => {
    await openInvoicesPage();

    expect(screen.queryByRole('button', {name: 'Wybierz datę wystawienia faktury do wyszukania'})).not.toBeNull();
  });
});
