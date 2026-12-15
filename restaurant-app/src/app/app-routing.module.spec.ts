import {routes} from './app-routing.module';
import {AuthenticationGuard} from './guard/authentication.guard';

/** Each worker page and the roles that may open it, as the side menu offers them. */
const WORKER_PAGES: Record<string, string[]> = {
  '': ['admin', 'manager', 'waiter'],
  'dashboard': ['admin', 'manager', 'waiter'],
  'employees': ['admin', 'manager'],
  'news': ['admin'],
  'menu': ['admin'],
  'orders': ['admin', 'manager', 'waiter'],
  'invoices': ['admin', 'manager'],
  'restaurant': ['admin'],
  'supply': ['admin', 'manager'],
  'statistics': ['admin', 'manager'],
  'reservations': ['admin', 'manager'],
};

describe('Worker page routes', () => {
  it('guard every worker page by login and allow exactly its roles', () => {
    const workerPages = routes.find(route => route.path === 'admin')?.children ?? [];

    const access = Object.fromEntries(workerPages.map(page =>
      [page.path, page.canActivate?.includes(AuthenticationGuard) ? page.data?.['role'] : 'not guarded']));
    expect(access).toEqual(WORKER_PAGES);
  });
});
