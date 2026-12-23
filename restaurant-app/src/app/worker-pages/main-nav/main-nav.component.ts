import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
	faArrowRightFromBracket,
	faBars,
	faBoxesStacked,
	faCartShopping,
	faChartLine,
	faHouseChimney,
	faInfo,
	faNewspaper,
	faPeopleGroup,
	faUser,
	faUtensils,
	faXmark,
	faFileInvoice,
	faCalendarDays,
} from '@fortawesome/free-solid-svg-icons';
import {
	NgbDropdown,
	NgbDropdownToggle,
	NgbDropdownMenu,
	NgbDropdownButtonItem,
	NgbDropdownItem,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';

import { textOf } from '../../forms/filters';
import { LanguageSwitcherComponent } from '../../shared/language-switcher/language-switcher.component';
import { SessionStore } from '../../store/session.store';
import { MainNavStore } from './main-nav.store';

/** The text key of the page title shown in the top bar, by the page's address. */
const HEADERS: Record<string, string> = {
	'/admin': 'workerNav.page.links.dashboard',
	'/admin/dashboard': 'workerNav.page.links.dashboard',
	'/admin/orders': 'workerNav.page.links.orders',
	'/admin/employees': 'workerNav.page.links.employees',
	'/admin/supply': 'workerNav.page.links.supply',
	'/admin/news': 'workerNav.page.links.news',
	'/admin/menu': 'workerNav.page.links.menu',
	'/admin/statistics': 'workerNav.page.links.statistics',
	'/admin/restaurant': 'workerNav.page.links.restaurant',
	'/admin/invoices': 'workerNav.page.links.invoices',
	'/admin/reservations': 'workerNav.page.links.reservations',
};

@Component({
	selector: 'app-main-nav',
	templateUrl: './main-nav.component.html',
	styleUrls: ['./main-nav.component.scss'],
	providers: [MainNavStore],
	host: { '(window:resize)': 'collapseMenu()' },
	imports: [
		LanguageSwitcherComponent,
		TranslatePipe,
		RouterLink,
		RouterLinkActive,
		FaIconComponent,
		NgbDropdown,
		NgbDropdownToggle,
		NgbDropdownMenu,
		NgbDropdownButtonItem,
		NgbDropdownItem,
		RouterOutlet,
	],
})
export class MainNavComponent {
	protected readonly store = inject(MainNavStore);
	protected readonly session = inject(SessionStore);
	private router = inject(Router);

	protected faBars = faBars;
	protected faXmark = faXmark;
	protected faArrowRightFromBracket = faArrowRightFromBracket;
	protected faPeopleGroup = faPeopleGroup;
	protected faUser = faUser;
	protected faHouseChimney = faHouseChimney;
	protected faBoxesStacked = faBoxesStacked;
	protected faNewspaper = faNewspaper;
	protected faCartShopping = faCartShopping;
	protected faUtensils = faUtensils;
	protected faChartLine = faChartLine;
	protected faInfo = faInfo;
	protected faFileInvoice = faFileInvoice;
	protected faCalendarDays = faCalendarDays;
	/** The page title, from the address. */
	protected readonly contentHeader = toSignal(
		this.router.events.pipe(map(() => MainNavComponent.getHeader(this.router.url))),
		{
			initialValue: MainNavComponent.getHeader(this.router.url),
		},
	);
	protected readonly isNavCollapsed = signal(false);
	protected readonly textOf = textOf;

	protected collapseMenu(): void {
		this.isNavCollapsed.set(true);
	}

	protected showMenu(): void {
		this.isNavCollapsed.update((collapsed) => !collapsed);
	}

	protected changeRestaurant(restaurantId: string | null): void {
		this.session.chooseRestaurant(restaurantId);
	}

	protected async logout(): Promise<void> {
		if (await this.store.logOut()) {
			void this.router.navigateByUrl('/login', { replaceUrl: true });
		}
	}

	private static getHeader(url: string): string {
		return HEADERS[url] ?? '';
	}
}
