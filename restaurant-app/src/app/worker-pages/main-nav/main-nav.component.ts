import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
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
import { map } from 'rxjs';

import { SessionStore } from '../../store/session.store';
import { MainNavStore } from './main-nav.store';

/** The page title shown in the top bar, by the page's address. */
const HEADERS: Record<string, string> = {
	'/admin': 'Panel główny',
	'/admin/dashboard': 'Panel główny',
	'/admin/orders': 'Zamówienia',
	'/admin/employees': 'Pracownicy',
	'/admin/supply': 'Zaopatrzenie',
	'/admin/news': 'Aktualności',
	'/admin/menu': 'Menu',
	'/admin/statistics': 'Statystyki',
	'/admin/restaurant': 'Restauracja',
	'/admin/invoices': 'Faktury',
	'/admin/reservations': 'Rezerwacje',
};

@Component({
	selector: 'app-main-nav',
	templateUrl: './main-nav.component.html',
	styleUrls: ['./main-nav.component.scss'],
	providers: [MainNavStore],
	host: { '(window:resize)': 'collapseMenu()' },
	imports: [
		RouterLink,
		RouterLinkActive,
		FaIconComponent,
		NgbDropdown,
		NgbDropdownToggle,
		NgbDropdownMenu,
		NgbDropdownButtonItem,
		NgbDropdownItem,
		ReactiveFormsModule,
		FormsModule,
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
