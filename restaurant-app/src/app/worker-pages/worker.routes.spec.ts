import { authenticationGuard } from '../guard/authentication.guard';
import { workerRoutes } from './worker.routes';

/** Each worker page and the roles that may open it, as the side menu offers them. */
const WORKER_PAGES: Record<string, string[]> = {
	'': ['admin', 'manager', 'waiter'],
	dashboard: ['admin', 'manager', 'waiter'],
	employees: ['admin', 'manager'],
	news: ['admin'],
	menu: ['admin'],
	orders: ['admin', 'manager', 'waiter'],
	invoices: ['admin', 'manager'],
	restaurant: ['admin'],
	supply: ['admin', 'manager'],
	statistics: ['admin', 'manager'],
	reservations: ['admin', 'manager'],
};

describe('Worker page routes', () => {
	it('guard every worker page by login and allow exactly its roles', () => {
		const workerPages = workerRoutes[0]?.children ?? [];

		const access = Object.fromEntries(
			workerPages.map((page) => {
				const roles: unknown = page.data?.['role'];

				return [page.path ?? '', page.canActivate?.includes(authenticationGuard) ? roles : 'not guarded'];
			}),
		);

		expect(access).toEqual(WORKER_PAGES);
	});
});
